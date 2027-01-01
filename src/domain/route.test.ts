import { expect, it } from "vitest";

import { ROUTES } from "./route";

it("서브카테고리 주소는 카테고리 아래 sub 경로로 만든다", () => {
  expect(ROUTES.products.byCategory("favor")).toBe("/products/favor");
  expect(ROUTES.products.bySubCategory("favor", "soap")).toBe(
    "/products/favor/sub/soap",
  );
});

it("삭제된 상품 목록은 휴지통 상위 경로 없이 관리자 경로 바로 아래에 둔다", () => {
  expect(ROUTES.admin.deletedProducts).toBe("/admin/deleted-products");
  expect(ROUTES.admin).not.toHaveProperty("trash");
});

it("결제와 로그인 주소에 상품 ID를 인코딩해 담는다", () => {
  expect(ROUTES.payment.checkout("product-1")).toBe(
    "/payment?productId=product-1",
  );
  expect(ROUTES.loginForCheckout("a&b=c")).toBe("/login?productId=a%26b%3Dc");
});

it("발행된 초대장과 샘플의 주소를 나눈다", () => {
  expect(ROUTES.invitation.detail("public-key-1")).toBe(
    "/invitations/public-key-1",
  );
  expect(ROUTES.preview.sample).toBe("/preview/sample");
  expect(ROUTES.preview.sampleTheme("blossom")).toBe("/preview/sample/blossom");
});

it("청첩장 편집과 미리보기는 주문과 다른 주소에 둔다", () => {
  expect(ROUTES.myInvitations.edit("order-1")).toBe("/my-invitations/order-1");
  expect(ROUTES.myInvitations.preview("order-1")).toBe(
    "/my-invitations/order-1/preview",
  );
  expect(ROUTES.myOrders).not.toHaveProperty("mobileInvitation");
});
