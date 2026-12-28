import "server-only";
import { definedFields } from "@/lib/defined-fields";
import mongoose from "mongoose";
import type { CreateOrderResult } from "@/domain/checkout";
import type { OrderDocument } from "@/server/db/order";
import { MobileInvitationModel } from "@/server/db/mobile-invitation";
import { OrderModel } from "@/server/db/order";
import { PaymentModel } from "@/server/db/payment";
import { ProductModel } from "@/server/db/product";
import { ReviewModel } from "@/server/db/review";
import type { CreateOrderInput } from "@/domain/schemas/order";
import type { AdminOrderListQuery } from "@/domain/schemas/admin-order-list";
import { isShippingRequired } from "@/domain/product-type";
import {
  encodeCursor,
  decodeCursor,
  isValidPageLimit,
  DEFAULT_PAGE_SIZE,
} from "@/domain/cursor";
import { generateUid } from "@/domain/id";
import { dbConnect } from "@/server/db/connect";
import type {
  AdminOrderList,
  OrderDetail,
  OrderListItem,
  OrderListPage,
  OrderStatus,
} from "@/domain/order";
import type { ProductCategory } from "@/domain/product-category";
import { AppError } from "@/domain/error";
import {
  ORDER_PAGE_SIZE,
  ADMIN_ORDER_SORT_KEYS,
  ORDER_STATUSES,
  resolveOrderSubCategory,
} from "@/domain/order";
import { listPremiumFeaturesByIds } from "./premium-feature";
import { findProductOrderTerms } from "./product";
import { requireAdmin, requireAuth } from "./auth";

const assertObjectIdLike = (id: string, label: string): void => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError("VALIDATION", `${label} 형식이 올바르지 않습니다.`);
  }
};

/**
 * 요청에 담긴 옵션을 DB의 실제 옵션 정보로 바꾼다. 상품에 연결되지 않은 옵션이나
 * 화면에서 본 것과 가격이 달라진 옵션은 거부한다.
 */
const resolveSelectedFeatures = async (
  requested: CreateOrderInput["product"]["selectedFeatures"],
  allowedFeatureIds: string[],
): Promise<CreateOrderInput["product"]["selectedFeatures"]> => {
  const features = await listPremiumFeaturesByIds(
    requested.map((f) => f.featureId),
  );
  const featuresById = new Map(features.map((f) => [f.id, f]));

  return requested.map(({ featureId, price }) => {
    const feature = featuresById.get(featureId);
    if (!feature || !allowedFeatureIds.includes(featureId)) {
      throw new AppError(
        "VALIDATION",
        "선택할 수 없는 옵션입니다. 상품 페이지에서 다시 주문해주세요.",
      );
    }
    if (price !== feature.additionalPrice) {
      throw new AppError(
        "VALIDATION",
        "옵션 가격이 변경되었습니다. 상품 페이지에서 다시 주문해주세요.",
      );
    }
    return {
      featureId,
      code: feature.code,
      label: feature.label,
      price: feature.additionalPrice,
    };
  });
};

const createOrder = async (
  data: CreateOrderInput,
): Promise<Omit<CreateOrderResult, "message">> => {
  const { userId } = await requireAuth();
  await dbConnect();

  assertObjectIdLike(userId, "사용자 ID");
  assertObjectIdLike(data.product.productId, "상품 ID");
  data.product.selectedFeatures.forEach((f) =>
    assertObjectIdLike(f.featureId, "옵션 ID"),
  );

  // REQ-5: 클라이언트가 보낸 수량을 신뢰하지 않고 DB에서 minQuantity/maxQuantity를
  // 다시 읽어 범위를 검증한다(요청 본문에는 이 두 값이 애초에 실리지 않는다).
  const terms = await findProductOrderTerms(data.product.productId);
  if (!terms) {
    throw new AppError("NOT_FOUND", "상품을 찾을 수 없습니다.");
  }
  if (terms.status !== "active") {
    throw new AppError("VALIDATION", "현재 판매하지 않는 상품입니다.");
  }
  const { minQuantity, maxQuantity, productType, category, subCategory } =
    terms;
  const quantity = data.product.quantity;
  if (!Number.isInteger(quantity) || quantity < minQuantity) {
    throw new AppError(
      "VALIDATION",
      `이 상품은 최소 ${minQuantity}개부터 주문할 수 있습니다.`,
    );
  }
  if (maxQuantity !== 0 && quantity > maxQuantity) {
    throw new AppError(
      "VALIDATION",
      `이 상품은 최대 ${maxQuantity}개까지 주문할 수 있습니다.`,
    );
  }

  // 실물 상품은 배송 정보가 필수다 — 사용자에게 보이는
  // 1차 방어선(REQ-5 수량 검증과 같은 패턴). Order 모델의 conditional required는
  // 이 체크를 우회하는 미래의 다른 코드 경로를 막는 최후 방어선일 뿐이다.
  if (
    isShippingRequired(productType) &&
    (!data.shipping?.receiver ||
      !data.shipping.phone ||
      !data.shipping.address ||
      !data.shipping.addressDetail)
  ) {
    throw new AppError("VALIDATION", "배송 정보를 입력해주세요.");
  }

  // 결제 금액은 DB 가격으로만 정한다. 요청에 담긴 가격은 사용자가 화면에서 본 금액과
  // 같은지 비교하는 데만 쓴다 — 다르면 본 적 없는 금액이 청구되지 않도록 거부한다.
  if (data.product.pricing.discountedPrice !== terms.discountedPrice) {
    throw new AppError(
      "VALIDATION",
      "상품 가격이 변경되었습니다. 상품 페이지에서 다시 주문해주세요.",
    );
  }
  const selectedFeatures = await resolveSelectedFeatures(
    data.product.selectedFeatures,
    terms.featureIds,
  );

  const merchantUid = generateUid("ORDER");

  // 최종 결제가 계산: 상품가*수량 + 옵션 합산 → 할인율 적용 → 고정 할인 차감 → 음수 방지
  const productTotal = terms.discountedPrice * quantity;
  const optionsTotal = selectedFeatures.reduce((acc, f) => acc + f.price, 0);
  const subTotal = productTotal + optionsTotal;
  const discounted =
    subTotal * (1 - (data.discountRate || 0)) - (data.discountAmount || 0);
  // 10000 * (1 - 0.8)은 1999.9999…가 되므로, 소수 계산 오차를 먼저 없앤 뒤 내림한다.
  const finalPrice = Math.max(0, Math.floor(Number(discounted.toFixed(6))));

  // DB 저장을 위한 최종 데이터 가공(Trans)
  const orderData = {
    ...data,
    userId: new mongoose.Types.ObjectId(userId),
    merchantUid,
    finalPrice,
    // 배송하지 않는 상품에 배송지가 함께 오면 저장하지 않는다.
    shipping: isShippingRequired(productType) ? data.shipping : undefined,
    product: {
      ...data.product,
      productType,
      category,
      subCategory,
      pricing: {
        originalPrice: terms.originalPrice,
        discountedPrice: terms.discountedPrice,
      },
      productId: new mongoose.Types.ObjectId(data.product.productId),
      selectedFeatures: selectedFeatures.map((f) => ({
        ...f,
        featureId: new mongoose.Types.ObjectId(f.featureId),
      })),
    },
  };

  const order = await OrderModel.create(orderData).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "주문 생성에 실패했습니다.",
    );
  });

  return {
    merchantUid: order.merchantUid,
    finalPrice: order.finalPrice,
    payMethod: order.payMethod,
    buyerName: order.buyerName,
    buyerEmail: order.buyerEmail,
    buyerPhone: order.buyerPhone,
    title: order.product.title,
    productType: order.product.productType,
    userId,
    productId: order.product.productId.toString(),
  };
};

const findOrderByMerchantUid = async (
  merchantUid: string,
): Promise<OrderDocument | null> => {
  await dbConnect();

  const order = await OrderModel.findOne({ merchantUid }).lean<OrderDocument>();

  return order;
};

/**
 * 목록 행이 필요로 하는 부속 정보(상품 카테고리, 청첩장 상태·공개키, 가상계좌 입금
 * 안내)를 주문에 붙인다. 첫 페이지(Server Component)와 더보기(route handler)가
 * 이 변환을 공유하므로 조회 진입점이 갈려도 행 shape은 하나로 유지된다.
 *
 * Client Component에 전달할 수 있도록 .lean() 결과의 ObjectId를 문자열로 변환한다.
 */
const createOrderListItemMapper = async (orders: OrderDocument[]) => {
  const productIds = [
    ...new Set(orders.map((order) => order.product.productId.toString())),
  ];
  const orderIds = orders.map((order) => order._id);
  const paymentIds = orders
    .map((order) => order.paymentId)
    .filter((paymentId) => paymentId !== undefined);

  const [products, invitations, payments, reviews] = await Promise.all([
    ProductModel.find({ _id: { $in: productIds } })
      .select("category")
      .lean(),
    MobileInvitationModel.find({ orderId: { $in: orderIds } })
      .select("orderId status publicKey")
      .lean(),
    paymentIds.length > 0
      ? PaymentModel.find({ _id: { $in: paymentIds } })
          .select("status methodDetail.virtualAccount")
          .lean()
      : [],
    ReviewModel.find({ orderId: { $in: orderIds } })
      .select("orderId rating content images")
      .lean(),
  ]);

  const categories = new Map(
    products.map((product) => [product._id.toString(), product.category]),
  );
  const invitationsByOrder = new Map(
    invitations.map((invitation) => [
      invitation.orderId.toString(),
      invitation,
    ]),
  );
  const paymentsById = new Map(
    payments.map((payment) => [payment._id.toString(), payment]),
  );
  const reviewsByOrder = new Map(
    reviews.map((review) => [
      review.orderId.toString(),
      {
        id: review._id.toString(),
        rating: review.rating,
        content: review.content,
        images: review.images,
      },
    ]),
  );

  return (order: OrderDocument): OrderListItem => {
    const invitation = invitationsByOrder.get(order._id.toString());
    const payment = order.paymentId
      ? paymentsById.get(order.paymentId.toString())
      : undefined;
    // 입금 대기 중인 가상계좌만 계좌번호를 노출한다 — 이미 입금·취소된 결제의
    // 계좌 정보는 행에서 안내할 이유가 없다.
    const virtualAccount =
      payment?.status === "PENDING"
        ? payment.methodDetail?.virtualAccount
        : undefined;

    const { _id, paymentId, product, ...orderFields } = order;
    const productId = product.productId.toString();
    const category = categories.get(productId);
    return {
      ...orderFields,
      id: _id.toString(),
      ...definedFields({
        paymentId: paymentId?.toString(),
        mobileInvitationStatus: invitation?.status,
        mobileInvitationPublicKey:
          invitation?.status === "published" ? invitation.publicKey : undefined,
        virtualAccount,
      }),
      review: reviewsByOrder.get(order._id.toString()) ?? null,
      userId: order.userId.toString(),
      product: {
        productId,
        productType: product.productType,
        ...(category !== undefined ? { category } : {}),
        ...definedFields({ subCategory: resolveOrderSubCategory(product) }),
        title: product.title,
        thumbnail: product.thumbnail,
        pricing: product.pricing,
        quantity: product.quantity,
        selectedFeatures: product.selectedFeatures.map((f) => ({
          ...f,
          featureId: f.featureId.toString(),
        })),
      },
    };
  };
};

interface OrderListInput {
  userId: string | mongoose.Types.ObjectId;
  status?: OrderStatus;
  category?: ProductCategory;
  cursor?: string;
  limit?: number;
}

/**
 * my-orders 목록 한 페이지를 조회한다 — (createdAt, _id) 복합 커서로 페이징하고,
 * 다음 페이지가 있으면 마지막 행 기준 커서를 함께 리턴한다. 같은 createdAt을 가진
 * 주문이 있어도 _id를 tie-breaker로 써서 행이 중복되거나 건너뛰어지지 않는다.
 */
const listOrdersForUser = async ({
  userId,
  status,
  category,
  cursor,
  limit = ORDER_PAGE_SIZE,
}: OrderListInput): Promise<OrderListPage> => {
  await dbConnect();

  const filter: mongoose.FilterQuery<OrderDocument> = { userId };

  if (status) {
    filter.orderStatus = status;
  }

  // 카테고리는 주문 스냅샷이 아니라 Product 문서에만 있으므로, 해당 카테고리
  // 상품 ID를 먼저 모아 주문 쪽 productId로 좁힌다.
  if (category) {
    const categoryProducts = await ProductModel.find({ category })
      .select("_id")
      .lean();
    filter["product.productId"] = {
      $in: categoryProducts.map((product) => product._id),
    };
  }

  if (cursor) {
    const decoded = decodeCursor(cursor);
    if (!decoded || !mongoose.isObjectIdOrHexString(decoded.id)) {
      throw new AppError("VALIDATION", "잘못된 페이지 커서입니다.");
    }
    filter.$or = [
      { createdAt: { $lt: decoded.createdAt } },
      {
        createdAt: decoded.createdAt,
        _id: { $lt: new mongoose.Types.ObjectId(decoded.id) },
      },
    ];
  }

  // 다음 페이지 존재 여부는 limit+1건을 읽어 판별한다(별도 count 쿼리 없이).
  const found = await OrderModel.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit + 1)
    .lean<OrderDocument[]>();

  const hasMore = found.length > limit;
  const orders = hasMore ? found.slice(0, limit) : found;
  const lastOrder = orders.at(-1);

  return {
    items:
      orders.length === 0
        ? []
        : orders.map(await createOrderListItemMapper(orders)),
    nextCursor:
      hasMore && lastOrder
        ? encodeCursor({
            createdAt: lastOrder.createdAt,
            id: lastOrder._id.toString(),
          })
        : null,
  };
};

interface AdminOrderListRow {
  _id: mongoose.Types.ObjectId;
  merchantUid: string;
  product: { title: string };
  orderStatus: OrderStatus;
  finalPrice: number;
  createdAt: Date;
}

/**
 * 관리자 전역 주문 목록 한 페이지 — 소유자 스코프 없이 전체 주문을 대상으로 하고,
 * MobileInvitation/Payment 조인 없이 주문 스냅샷만으로 채울 수 있는 필드만 select한다.
 */
const listAdminOrders = async ({
  q,
  status,
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
  sort = "createdAt",
  direction = "desc",
}: AdminOrderListQuery): Promise<AdminOrderList> => {
  await requireAdmin();

  if (!isValidPageLimit(limit) || !Number.isInteger(page) || page < 1) {
    throw new AppError("VALIDATION", "잘못된 페이지 크기입니다.");
  }
  if (status && !ORDER_STATUSES.includes(status)) {
    throw new AppError("VALIDATION", "잘못된 주문 상태입니다.");
  }
  if (!ADMIN_ORDER_SORT_KEYS.includes(sort)) {
    throw new AppError("VALIDATION", "잘못된 정렬 기준입니다.");
  }
  if (direction !== "asc" && direction !== "desc") {
    throw new AppError("VALIDATION", "잘못된 정렬 방향입니다.");
  }

  await dbConnect();

  const filter: mongoose.FilterQuery<OrderDocument> = {};

  if (status) {
    filter.orderStatus = status;
  }

  const term = q?.trim();
  if (term) {
    // 주문번호는 유일 식별자다 — 부분일치로 흩뿌리지 않고 완전일치로만 찾는다.
    filter.merchantUid = term;
  }

  const sortDirection = direction === "asc" ? 1 : -1;
  const [orders, total] = await Promise.all([
    OrderModel.find(filter)
      .select("merchantUid product.title orderStatus finalPrice createdAt")
      .sort({ [sort]: sortDirection, _id: sortDirection })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean<AdminOrderListRow[]>(),
    OrderModel.countDocuments(filter),
  ]).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "주문 목록 조회에 실패했습니다.",
    );
  });

  return {
    items: orders.map((order) => ({
      id: order._id.toString(),
      merchantUid: order.merchantUid,
      productTitle: order.product.title,
      orderStatus: order.orderStatus,
      finalPrice: order.finalPrice,
      createdAt: order.createdAt,
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

/**
 * 주문 상세는 페이지 접근 권한과 별도로 주문 소유권을 확인한다.
 */
const getOwnedOrderDetail = async (
  orderId: string,
  userId: string,
): Promise<OrderDetail> => {
  await dbConnect();

  const order = await requireOwnedOrder(orderId, userId);
  const toOrderListItem = await createOrderListItemMapper([order]);

  const payment = order.paymentId
    ? await PaymentModel.findById(order.paymentId).lean()
    : null;

  return {
    order: toOrderListItem(order),
    payment: payment
      ? {
          status: payment.status,
          requestAmount: payment.requestAmount,
          ...definedFields({
            payMethod: payment.payMethod,
            paidAmount: payment.paidAmount,
            paidAt: payment.paidAt,
            failedAt: payment.failedAt,
            failReason: payment.failReason,
            cancelledAt: payment.cancelledAt,
            cancelAmount: payment.cancelAmount,
            cancelReason: payment.cancelReason,
            receiptUrl: payment.receiptUrl,
            virtualAccount: payment.methodDetail?.virtualAccount,
          }),
        }
      : null,
  };
};

const requireOwnedOrder = async (
  orderId: string,
  userId: string,
): Promise<OrderDocument> => {
  if (!mongoose.isObjectIdOrHexString(orderId)) {
    throw new AppError("NOT_FOUND", "주문을 찾을 수 없습니다.");
  }

  const order = await OrderModel.findById(orderId).lean<OrderDocument>();
  if (!order) {
    throw new AppError("NOT_FOUND", "주문을 찾을 수 없습니다.");
  }
  if (order.userId.toString() !== userId) {
    throw new AppError("FORBIDDEN", "본인 주문만 조회할 수 있습니다.");
  }

  return order;
};

const BUYER_CANCEL_REASON = "주문자 취소";

/**
 * 결제 전 주문(PENDING) 취소 — 결제창을 띄우기 전에 만들어진 주문이라 PortOne이
 * 관여하지 않고 주문 상태만 전이시킨다. 가상계좌가 발급된 PENDING 주문(paymentId
 * 있음)은 이 경로로 취소하지 않는다 — 입금이 이미 진행 중일 수 있어 PortOne 취소를
 * 거쳐야 하고, 그 흐름은 개별 입금기한 만료가 담당한다.
 */
const cancelPendingOrder = async (orderId: string): Promise<void> => {
  await dbConnect();

  const { userId } = await requireAuth();
  const order = await requireOwnedOrder(orderId, userId);

  if (order.orderStatus !== "PENDING") {
    throw new AppError("VALIDATION", "결제 전 주문만 취소할 수 있습니다.");
  }
  // paymentId는 syncPayment가 가상계좌 발급을 확인한 뒤에 붙으므로, 그 확인 전
  // 구간까지 덮으려면 주문의 결제수단 자체도 함께 본다.
  if (order.paymentId || order.payMethod === "VIRTUAL_ACCOUNT") {
    throw new AppError(
      "VALIDATION",
      "가상계좌 입금 대기 주문은 입금기한이 지나면 자동으로 취소됩니다.",
    );
  }

  await OrderModel.updateOne(
    { _id: order._id },
    {
      $set: {
        orderStatus: "CANCELLED",
        cancelledAt: new Date(),
        cancelReason: BUYER_CANCEL_REASON,
      },
    },
    { runValidators: true },
  ).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "주문 취소에 실패했습니다.",
    );
  });
};

export {
  createOrder,
  findOrderByMerchantUid,
  listOrdersForUser,
  listAdminOrders,
  getOwnedOrderDetail,
  cancelPendingOrder,
};
