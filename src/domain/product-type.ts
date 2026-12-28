import { MOBILE_INVITATION_EXPIRY_DAYS } from "./mobile-invitation";
import {
  INVITATION_CATEGORY,
  MOBILE_WEDDING_INVITATION_SUB_CATEGORY,
  type ProductCategory,
  type SubCategory,
} from "./product-category";
import { ROUTES } from "./route";

// physical은 배송이 필요한 상품, digital은 배송 없이 온라인으로 제공하는 상품이다.
const PRODUCT_TYPES = ["physical", "digital"] as const;

type ProductType = (typeof PRODUCT_TYPES)[number];

// 상품을 등록할 때 저장할 종류를 정한다. 저장한 뒤 배송지가 필요한지는 카테고리가
// 아니라 저장된 productType을 본다.
const resolveProductType = (category: ProductCategory): ProductType =>
  category === INVITATION_CATEGORY ? "digital" : "physical";

// 종류를 모르면 배송지를 빠뜨리지 않도록 필요하다고 본다.
const isShippingRequired = (productType: ProductType | undefined): boolean =>
  productType !== "digital";

// 결제 후 입력 폼은 서브카테고리마다 다르다. 폼이 없는 서브카테고리는 넣지 않는다.
const CUSTOMER_INPUT_ROUTES: Partial<
  Record<SubCategory, (orderId: string) => string>
> = {
  [MOBILE_WEDDING_INVITATION_SUB_CATEGORY]: ROUTES.myOrders.mobileInvitation,
};

// 상품 상세와 주문 요약이 함께 보여 주는 안내 문구다.
const PRODUCT_TYPE_NOTICES: Record<ProductType, readonly string[]> = {
  digital: [
    "결제 후 내 주문에서 초대장 정보를 입력하고 발행할 수 있습니다.",
    `발행한 초대장은 예식일 ${MOBILE_INVITATION_EXPIRY_DAYS}일 뒤까지 볼 수 있습니다.`,
    "디지털 상품 특성상 구매 후 환불이 불가합니다.",
  ],
  physical: ["입력한 배송지로 배송됩니다."],
};

export {
  PRODUCT_TYPES,
  PRODUCT_TYPE_NOTICES,
  resolveProductType,
  isShippingRequired,
  CUSTOMER_INPUT_ROUTES,
  type ProductType,
};
