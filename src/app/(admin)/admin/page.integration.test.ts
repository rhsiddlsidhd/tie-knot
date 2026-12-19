// @vitest-environment node
//
// page.tsx가 verifySession → getDashboardStatsService → 통계 카드·최근 주문으로
// 이어지는 배선을 실제로 올바르게 연결하는지 검증한다. 서비스 내부 집계 로직
// 자체는 src/server/data/dashboard.integration.test.ts가, 화면에 보이는
// 결과는 page.test.tsx가 이미 담당하므로 여기서 다시 검증하지 않는다.
// JSX는 함수 호출이 아니라 엘리먼트 서술자라, `await page()`가 반환한 트리에서
// 카드 엘리먼트의 props만 검사하고 렌더링은 하지 않는다(jsdom 불필요).
//
// 인증 경계는 auth.integration.test.ts가 verifySession() 자체의 redirect 계약을
// (세션 없음/role 불일치/성공 3가지) 이미 촘촘히 덮고 있다. 여기서는 그 함수
// 자체를 다시 검증하지 않고, "page.tsx가 verifySession('ADMIN')을 실제로 그
// 인자로 호출하는지"와 "실패 시 뒤 단계(getDashboardStatsService)로 진행하지
// 않는지"(01_ui_flow.md §6 "순차 await, Promise.all 아님" 계약)만 회귀 확인한다
// — route.integration.test.ts가 requireAuth를 partial mock으로 대체하는 것과
// 같은 원리(세션/쿠키/JWT 발급 자체는 이 페이지의 검증 대상이 아니다).
import { assert, describe, it, expect, beforeEach, afterAll, vi } from "vitest";
import { Children, isValidElement } from "react";
import type { ComponentType, ReactNode } from "react";
import mongoose from "mongoose";
import type * as AuthServiceModule from "@/server/data/auth";
import type * as DashboardServiceModule from "@/server/data/dashboard";
import { dbConnect } from "@/server/db/connect";
import { buildOrderInput } from "@test/support/factories/build-order-input";
import { buildProductInput } from "@test/support/factories/build-product-input";
import { buildUserDocumentInput } from "@test/support/factories/user";
import { clearCollections } from "@test/support/setup/clear-collections";
import { OrderModel } from "@/server/db/order";
import { ProductModel } from "@/server/db/product";

const authState = vi.hoisted((): { role: "ADMIN" | "USER" | null } => ({
  role: "ADMIN",
}));

vi.mock("@/server/data/dashboard", async (importOriginal) => {
  const actual = await importOriginal<typeof DashboardServiceModule>();
  return {
    ...actual,
    getDashboardStatsService: vi.fn(actual.getDashboardStatsService),
  };
});

vi.mock("@/server/data/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof AuthServiceModule>();
  return {
    ...actual,
    verifySession: vi.fn(async (requiredRole?: string) => {
      if (!authState.role) {
        throw new Error("REDIRECT:/login");
      }
      if (requiredRole && authState.role !== requiredRole) {
        throw new Error("REDIRECT:/");
      }
      return {
        userId: "admin-id",
        email: "admin@example.com",
        role: authState.role,
      };
    }),
  };
});

import { createOrderService } from "@/server/data/order";
import { createProductService } from "@/server/data/product";
import { getDashboardStatsService } from "@/server/data/dashboard";
import { verifySession } from "@/server/data/auth";
import { UserModel } from "@/server/db/user";
import page from "./page";
import { DashboardStatCard } from "./_components/DashboardStatCard";
import { RecentOrdersCard } from "./_components/RecentOrdersCard";

const findProps = <Props>(
  node: ReactNode,
  component: ComponentType<Props>,
): Props[] =>
  Children.toArray(node).flatMap((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return [];
    if (child.type === component) return [child.props as Props];
    return findProps(child.props.children, component);
  });

const readDashboard = (element: ReactNode) => {
  const cards = findProps(element, RecentOrdersCard);
  expect(cards).toHaveLength(1);
  const [card] = cards;
  assert.isDefined(card);
  return {
    cardValues: Object.fromEntries(
      findProps(element, DashboardStatCard).map(({ title, value }) => [
        title,
        value,
      ]),
    ),
    recentOrders: card.orders,
  };
};

describe("(admin)/admin/page — 통합(DB~page.tsx 데이터 배선)", () => {
  beforeEach(async () => {
    await dbConnect();
    await clearCollections();
    authState.role = "ADMIN";
    vi.mocked(verifySession).mockClear();
    vi.mocked(getDashboardStatsService).mockClear();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it("골든패스: DB에 시딩한 실제 데이터가 getDashboardStatsService를 거쳐 통계 카드와 최근 주문에 전달된다", async () => {
    const productInput = buildProductInput({ title: "실데이터 검증용 상품" });
    await createProductService(productInput);
    const product = await ProductModel.findOne({
      title: productInput.title,
    })
      .lean()
      .orFail();

    const orderInput = buildOrderInput();
    const order = await createOrderService({
      ...orderInput,
      product: { ...orderInput.product, productId: product._id.toString() },
    });
    // createdAt/confirmedAt은 timestamps 옵션으로 채워지고 immutable로 잠기므로
    // 두 보호를 모두 풀어야 한다(dashboard.integration.test.ts와 동일 패턴).
    await OrderModel.updateOne(
      { _id: order._id },
      { $set: { orderStatus: "CONFIRMED", confirmedAt: new Date() } },
      { timestamps: false, overwriteImmutable: true },
    );

    await UserModel.create(buildUserDocumentInput());

    const { cardValues, recentOrders } = readDashboard(await page());

    expect(verifySession).toHaveBeenCalledWith("ADMIN");
    expect(getDashboardStatsService).toHaveBeenCalledTimes(1);

    expect(cardValues).toEqual({
      "등록 상품": "1",
      "총 매출": `₩${order.finalPrice.toLocaleString()}`,
      "결제 주문": "1",
      "활동 회원": "1",
    });
    expect(recentOrders).toMatchObject([{ merchantUid: order.merchantUid }]);
  });

  it("빈 DB 상태(상태 C+D — 머지 직후 실제로 보게 될 화면, 01_ui_flow.md §5.1): 주문/상품/회원이 0건이어도 에러 없이 전 지표가 0·최근 주문은 빈 배열로 전달된다", async () => {
    const { cardValues, recentOrders } = readDashboard(await page());

    expect(cardValues).toEqual({
      "등록 상품": "0",
      "총 매출": "₩0",
      "결제 주문": "0",
      "활동 회원": "0",
    });
    expect(recentOrders).toEqual([]);
  });

  it("회귀: ADMIN이 아닌 세션이면 verifySession이 거부하고 getDashboardStatsService는 호출되지 않는다", async () => {
    authState.role = "USER";

    await expect(page()).rejects.toThrow("REDIRECT:/");

    expect(verifySession).toHaveBeenCalledWith("ADMIN");
    expect(getDashboardStatsService).not.toHaveBeenCalled();
  });

  it("회귀: 미인증 세션이면 로그인 페이지로 redirect되고 getDashboardStatsService는 호출되지 않는다", async () => {
    authState.role = null;

    await expect(page()).rejects.toThrow("REDIRECT:/login");

    expect(getDashboardStatsService).not.toHaveBeenCalled();
  });
});
