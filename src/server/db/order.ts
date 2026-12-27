import "server-only";
import type { Types, Model } from "mongoose";
import mongoose, { Schema } from "mongoose";
import type { PayMethod } from "@/domain/payment";
import type { ProductCategory } from "@/domain/product-category";
import { PAY_METHOD } from "@/domain/payment";
import { PRODUCT_CATEGORIES } from "@/domain/product-category";
import {
  isShippingRequired,
  PRODUCT_TYPES,
  type ProductType,
} from "@/domain/product-type";
import type { OrderJson } from "@/domain/order";
interface ProductPricing {
  originalPrice: number;
  discountedPrice: number;
}
interface SelectedFeatureSnapShot {
  featureId: Types.ObjectId | string;
  code: string;
  label: string;
  price: number;
}

interface ProductSnapShot {
  productId: Types.ObjectId | string;
  title: string;
  thumbnail: string;
  productType: ProductType;
  category: ProductCategory;
  pricing: ProductPricing;
  quantity: number;
  selectedFeatures: SelectedFeatureSnapShot[];
}

interface ShippingInfo {
  receiver: string;
  phone: string;
  address: string;
  addressDetail: string;
}

const selectedFeatureSnapshotSchema = new Schema<SelectedFeatureSnapShot>(
  {
    // ref를 두지 않는다 — 이 id는 결제 시점의 식별자 기록이지 살아 있는 외래키가
    // 아니다. Feature 문서는 참조 상품이 없으면 하드 삭제되므로 populate하면
    // 지워진 기능에서 null이 나온다. 주문이 읽어야 할 값은 옆의 code/label/price다.
    featureId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    code: { type: String, required: true },
    label: { type: String, required: true },
    price: { type: Number, required: true },
  },
  {
    _id: false,
  },
);

const productSnapshotSchema = new Schema<ProductSnapShot>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    title: { type: String, required: true },
    thumbnail: { type: String, required: true },
    productType: { type: String, enum: PRODUCT_TYPES, required: true },
    category: { type: String, enum: PRODUCT_CATEGORIES, required: true },
    pricing: {
      originalPrice: { type: Number, required: true },
      discountedPrice: {
        type: Number,
        required: true,
      },
    },
    quantity: { type: Number, required: true, default: 1 },
    selectedFeatures: {
      type: [selectedFeatureSnapshotSchema],
      default: [],
    },
  },
  { _id: false },
);

const shippingInfoSchema = new Schema<ShippingInfo>(
  {
    receiver: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    addressDetail: { type: String, required: true },
  },
  { _id: false },
);

const ORDER_STATUS = [
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
] as const;

type OrderStatusType = (typeof ORDER_STATUS)[number];

interface OrderDocument {
  _id: Types.ObjectId;
  merchantUid: string;
  userId: Types.ObjectId | string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  product: ProductSnapShot;
  // digital 상품은 배송이 필요 없어 없을 수 있다 — required 여부는
  // orderDocumentSchema.shipping의 conditional required(형제 필드 product.productType 참조)가 정한다.
  shipping?: ShippingInfo;
  finalPrice: number;
  discountRate: number;
  discountAmount: number;
  payMethod: PayMethod;
  orderStatus: OrderStatusType;
  paymentId?: Types.ObjectId | string;
  // 결제 완료(CONFIRMED 전이) 시각 — coupleInfo 미입력 주문 자동취소 기한 계산용.
  confirmedAt?: Date;
  cancelledAt?: Date;
  cancelReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderDocumentSchema = new Schema<OrderDocument>(
  {
    // 식별자
    merchantUid: { type: String, required: true, unique: true },
    // 구매자
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true, // getOrdersByUserId가 이 필드로 조회한다
    },

    // 공통 Dto
    buyerName: { type: String, required: true },
    buyerEmail: { type: String, required: true },
    buyerPhone: { type: String, required: true },

    // 상품정보
    product: { type: productSnapshotSchema, required: true },
    // 서비스 검증을 거치지 않은 주문도 상품 종류에 따라 배송지 누락을 막는다.
    shipping: {
      type: shippingInfoSchema,
      required: function (
        this: OrderDocument | mongoose.Query<unknown, OrderDocument>,
      ) {
        // 쿼리에서 상품 종류를 확인할 수 없으면 배송지를 필수로 유지한다.
        const productType =
          this instanceof mongoose.Query
            ? (this.get("product.productType") ??
              this.get("product")?.productType ??
              this.getFilter()["product.productType"])
            : this.product.productType;
        return isShippingRequired(productType);
      },
    },
    finalPrice: { type: Number, required: true },
    discountRate: { type: Number, default: 0, min: 0, max: 1 },
    discountAmount: { type: Number, default: 0 },

    // 결제 수단
    payMethod: {
      type: String,
      enum: PAY_METHOD,
      required: true,
    },

    // 주문 상태
    orderStatus: {
      type: String,
      enum: ORDER_STATUS,
      required: true,
      default: "PENDING",
    },

    // 결제 참조
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment" },

    // 이력
    confirmedAt: { type: Date },
    cancelledAt: { type: Date },
    cancelReason: { type: String },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
    },
  },
);

// my-orders 목록은 (유저 + 상태 필터) 조건에 createdAt 내림차순 커서 페이징을 얹는다 —
// 상태 필터가 걸린 조회가 정렬까지 인덱스로 처리되도록 복합 인덱스를 둔다.
orderDocumentSchema.index({ userId: 1, orderStatus: 1, createdAt: -1 });

// 스케줄러 배치(/api/cron/expired-orders) 전용 — 배치 쿼리는 userId 필터가 없어
// 위 인덱스의 선두 필드를 못 쓴다(안 붙이면 COLLSCAN). sparse는 붙이지 않는다 —
// paymentId: null 쿼리가 필드 누락 문서와도 매칭돼야 하는데 sparse면 그 문서들이
// 인덱스에서 빠진다.
orderDocumentSchema.index({ orderStatus: 1, paymentId: 1, createdAt: 1 }); // listExpiredPendingOrdersForAllUsers
orderDocumentSchema.index({ orderStatus: 1, confirmedAt: 1 }); // listExpiredAwaitingMobileInvitationOrdersForAllUsers

// 관리자 대시보드 "최근 주문" + 관리자 전역 주문 목록(상태 필터 없음) 전용 — 둘 다
// 위 복합 인덱스(선두 필드가 userId/orderStatus)를 못 쓴다. _id를 tie-break로
// 포함해 listAdminOrders의 (createdAt desc, _id desc) 정렬을 전부
// 인덱스로 커버한다 — createdAt만 있으면 같은 createdAt인 문서들의 _id 정렬은
// blocking in-memory SORT로 떨어진다(32MB 상한에 걸리면 쿼리 자체가 실패한다).
orderDocumentSchema.index({ createdAt: -1, _id: -1 });

// 관리자 전역 주문 목록의 상태 필터 조회 전용 — 위 { userId, orderStatus, createdAt }
// 인덱스는 선두가 userId라 소유자 스코프 없는 전역 상태 필터 조회엔 못 쓴다.
orderDocumentSchema.index({ orderStatus: 1, createdAt: -1, _id: -1 });

// HMR 시 중복 등록을 막고 쿼리 오버로드가 충돌하지 않도록 기존 모델의 타입을 명시한다.
const OrderModel =
  (mongoose.models.Order as Model<OrderDocument>) ||
  mongoose.model<OrderDocument>("Order", orderDocumentSchema);

const setOrderCancelReason = (
  order: mongoose.HydratedDocument<OrderDocument>,
  reason: OrderDocument["cancelReason"],
) => {
  // 재전송에서 사유가 사라지면 Mongoose가 기존 필드를 $unset해야 한다.
  order.set("cancelReason", reason);
};

export {
  OrderModel,
  setOrderCancelReason,
  type OrderJson,
  type ShippingInfo,
  type OrderDocument,
};
