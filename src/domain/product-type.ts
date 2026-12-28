import { MOBILE_INVITATION_EXPIRY_DAYS } from "./mobile-invitation";
import {
  MOBILE_WEDDING_INVITATION_SUB_CATEGORY,
  type SubCategory,
} from "./product-category";
import { ROUTES } from "./route";

// physical은 배송이 필요한 상품, digital은 배송 없이 온라인으로 제공하는 상품이다.
const PRODUCT_TYPES = ["physical", "digital"] as const;

type ProductType = (typeof PRODUCT_TYPES)[number];

const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  physical: "실물 상품",
  digital: "디지털 상품",
};

const PRODUCT_TYPE_COMBINATION_MESSAGE =
  "모바일 청첩장은 디지털 상품만 선택할 수 있습니다.";

// 상품 종류는 운영자가 등록할 때 고른다. 모바일 청첩장만 digital로 정해져 있다.
const isProductTypeAllowed = (
  subCategory: string,
  productType: ProductType,
): boolean =>
  subCategory !== MOBILE_WEDDING_INVITATION_SUB_CATEGORY ||
  productType === "digital";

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

// 모바일 청첩장이 아닌 디지털 상품에는 초대장 입력과 발행 단계가 없다.
const DIGITAL_PRODUCT_NOTICES: readonly string[] = [
  "배송 없이 온라인으로 제공됩니다.",
  "디지털 상품 특성상 구매 후 환불이 불가합니다.",
];

const resolveProductNotices = ({
  productType,
  subCategory,
}: {
  productType: ProductType;
  subCategory?: SubCategory | undefined;
}): readonly string[] =>
  productType === "digital" &&
  subCategory !== MOBILE_WEDDING_INVITATION_SUB_CATEGORY
    ? DIGITAL_PRODUCT_NOTICES
    : PRODUCT_TYPE_NOTICES[productType];

export {
  PRODUCT_TYPES,
  PRODUCT_TYPE_LABELS,
  PRODUCT_TYPE_COMBINATION_MESSAGE,
  PRODUCT_TYPE_NOTICES,
  isProductTypeAllowed,
  isShippingRequired,
  resolveProductNotices,
  CUSTOMER_INPUT_ROUTES,
  type ProductType,
};
