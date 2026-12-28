import type { PayMethod, PayStatus } from "./payment";
import type { ProductCategory, SubCategory } from "./product-category";
import type { ProductType } from "./product-type";
import type { CursorPage } from "./cursor";
import type { OffsetList } from "./offset";
import { DEFAULT_PAGE_SIZE } from "./cursor";
import { MOBILE_WEDDING_INVITATION_SUB_CATEGORY } from "./product-category";

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
] as const;

type OrderStatus = (typeof ORDER_STATUSES)[number];

/** 결제가 이미 반영된 주문 상태 — 매출/결제주문 집계의 모집단이다.
 *  server/data/payment.ts의 isPaymentAppliedStatus와 같은 정의를 공유한다. */
const PAID_ORDER_STATUSES = ["CONFIRMED", "COMPLETED"] as const;

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "주문대기",
  CONFIRMED: "결제완료",
  COMPLETED: "완료",
  CANCELLED: "취소",
};

const ORDER_STATUS_BADGE_VARIANTS: Record<
  OrderStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  PENDING: "secondary",
  CONFIRMED: "default",
  COMPLETED: "default",
  CANCELLED: "destructive",
};

interface OrderJson {
  id: string;
  merchantUid: string;
  mobileInvitationStatus?: "draft" | "published";
  userId: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  product: {
    productId: string;
    productType: ProductType;
    category?: ProductCategory;
    subCategory?: SubCategory;
    title: string;
    thumbnail: string;
    pricing: { originalPrice: number; discountedPrice: number };
    quantity: number;
    selectedFeatures: Array<{
      featureId: string;
      code: string;
      label: string;
      price: number;
    }>;
  };
  finalPrice: number;
  discountRate: number;
  discountAmount: number;
  payMethod: PayMethod;
  orderStatus: OrderStatus;
  paymentId?: string;
  confirmedAt?: Date;
  cancelledAt?: Date;
  cancelReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

// 서브카테고리를 저장하기 전에 만든 주문에는 값이 없다. 그때 팔던 디지털 상품은 모바일
// 청첩장뿐이므로 그 값으로 읽고, 실물 상품은 정할 수 없어 비워 둔다.
const resolveOrderSubCategory = ({
  productType,
  subCategory,
}: {
  productType: ProductType;
  subCategory?: SubCategory | undefined;
}): SubCategory | undefined =>
  subCategory ??
  (productType === "digital"
    ? MOBILE_WEDDING_INVITATION_SUB_CATEGORY
    : undefined);

// 가상계좌 발급 주문의 입금 안내 — Payment.methodDetail.virtualAccount에서 목록 표시에
// 필요한 필드만 추린 것이다.
interface OrderVirtualAccount {
  bank?: string;
  accountNumber: string;
  remitteeName?: string;
  expiredAt?: Date;
}

// my-orders 카드가 "리뷰 작성"/"리뷰 보기·수정" 버튼을 렌더+수정 폼을 미리 채우는 데
// 필요한 최소 필드만 담는다 — 목록 조회 시점에 이미 join하므로 편집 다이얼로그를 열 때
// 별도 조회(route handler 등)가 필요 없다.
interface OrderReviewSummary {
  id: string;
  rating: number;
  content: string;
  images: string[];
}

// 목록 한 행이 실제로 그리는 데 필요한 것까지 합친 형태 — 주문 문서 자체에는 없고
// 다른 컬렉션(MobileInvitation/Payment/Review)에서 채워지는 값이 붙는다.
type OrderListItem = OrderJson & {
  mobileInvitationPublicKey?: string;
  virtualAccount?: OrderVirtualAccount;
  // 이 주문에 이미 작성된 리뷰 — 없으면 null. orderStatus===COMPLETED와 이 값의
  // 존재로 "작성/보기·수정" 버튼을 분기한다.
  review: OrderReviewSummary | null;
};

type OrderListPage = CursorPage<OrderListItem>;

// 목록 한 페이지에 담는 주문 수 — RSC 첫 페이지와 더보기(route handler)가 같은 값을 쓴다.
const ORDER_PAGE_SIZE = DEFAULT_PAGE_SIZE;

// 관리자 전역 주문 목록 한 행 — my-orders(OrderListItem)와 달리 소유자 스코프가 없고
// MobileInvitation/Payment 조인 없이 주문 스냅샷만으로 표시 가능한 필드만 추린다.
interface AdminOrderListItem {
  id: string;
  merchantUid: string;
  productTitle: string;
  orderStatus: OrderStatus;
  finalPrice: number;
  createdAt: Date;
}

const ADMIN_ORDER_SORT_KEYS = ["createdAt", "finalPrice"] as const;
type AdminOrderSortKey = (typeof ADMIN_ORDER_SORT_KEYS)[number];
type AdminOrderList = OffsetList<AdminOrderListItem>;

// 주문 상세의 결제 내역 — Payment 문서에서 화면이 실제로 그리는 필드만 추린다.
interface OrderPaymentSummary {
  status: PayStatus;
  payMethod?: PayMethod;
  requestAmount: number;
  paidAmount?: number;
  paidAt?: Date;
  failedAt?: Date;
  failReason?: string;
  cancelledAt?: Date;
  cancelAmount?: number;
  cancelReason?: string;
  receiptUrl?: string;
  virtualAccount?: OrderVirtualAccount;
}

interface OrderDetail {
  order: OrderListItem;
  payment: OrderPaymentSummary | null;
}

export {
  ORDER_STATUSES,
  PAID_ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_BADGE_VARIANTS,
  ORDER_PAGE_SIZE,
  ADMIN_ORDER_SORT_KEYS,
  resolveOrderSubCategory,
  type OrderStatus,
  type OrderJson,
  type OrderVirtualAccount,
  type OrderReviewSummary,
  type OrderListItem,
  type OrderListPage,
  type AdminOrderListItem,
  type AdminOrderList,
  type AdminOrderSortKey,
  type OrderPaymentSummary,
  type OrderDetail,
};
