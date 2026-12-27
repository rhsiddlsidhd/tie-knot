import {
  MOBILE_INVITATION_CATEGORY,
  type ProductCategory,
} from "./product-category";
import { ROUTES } from "./route";

// physical은 배송이 필요한 상품, digital은 배송 없이 온라인으로 제공하는 상품이다.
// 지금 digital 상품은 모바일 초대장뿐이라 초대장 정보 입력도 이 값으로 판단한다.
const PRODUCT_TYPES = ["physical", "digital"] as const;

type ProductType = (typeof PRODUCT_TYPES)[number];

// 상품을 등록할 때 저장할 종류를 정한다. 저장한 뒤의 처리는 카테고리가 아니라
// 저장된 productType을 본다.
const resolveProductType = (category: ProductCategory): ProductType =>
  category === MOBILE_INVITATION_CATEGORY ? "digital" : "physical";

// 종류를 모르면 배송지를 빠뜨리지 않도록 필요하다고 본다.
const isShippingRequired = (productType: ProductType | undefined): boolean =>
  productType !== "digital";

const CUSTOMER_INPUT_ROUTES: Partial<
  Record<ProductType, (orderId: string) => string>
> = {
  digital: ROUTES.myOrders.mobileInvitation,
};

export {
  PRODUCT_TYPES,
  resolveProductType,
  isShippingRequired,
  CUSTOMER_INPUT_ROUTES,
  type ProductType,
};
