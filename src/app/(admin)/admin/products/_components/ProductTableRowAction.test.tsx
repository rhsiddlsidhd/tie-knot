import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const refreshMock = vi.fn();
const onRefreshed = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

vi.mock("@/server/actions/delete-product-action", () => ({
  deleteProductAction: vi.fn(),
}));
vi.mock("@/server/actions/restore-product-action", () => ({
  restoreProductAction: vi.fn(),
}));
vi.mock("@/server/actions/permanently-delete-product-action", () => ({
  permanentlyDeleteProductAction: vi.fn(),
}));

import { deleteProductAction } from "@/server/actions/delete-product-action";
import { restoreProductAction } from "@/server/actions/restore-product-action";
import { permanentlyDeleteProductAction } from "@/server/actions/permanently-delete-product-action";
import type { Product } from "@/domain/product";
import { ProductTableRowAction } from "./ProductTableRowAction";
import type { ProductTableRowProps } from "./ProductTableRow";
import { MOBILE_INVITATION_CATEGORY } from "@/domain/product-category";
import {
  createAppStore,
  type AppStoreApi,
} from "@/client/stores/create-app-store";
import { StoreProvider } from "@/client/stores/StoreProvider";

const buildProduct = (overrides?: Partial<Product>): Product => ({
  _id: "507f1f77bcf86cd799439011",
  authorId: "507f1f77bcf86cd799439012",
  title: "봄맞이 청첩장",
  description: "봄 시즌 한정 모바일 청첩장 템플릿입니다.",
  thumbnail: "https://example.com/thumbnail.jpg",
  price: 9900,
  category: MOBILE_INVITATION_CATEGORY,
  subCategory: "wedding",
  isPremium: false,
  featureIds: [],
  isFeatured: false,
  priority: 0,
  likes: [],
  views: 0,
  salesCount: 0,
  discount: { discountType: "rate", value: 0 },
  status: "active",
  theme: "default",
  isLiked: false,
  discountedPrice: 9900,
  images: [],
  minQuantity: 1,
  maxQuantity: 0,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ratingAverage: 0,
  ratingCount: 0,
  deletedAt: null,
  ...overrides,
});

// ProductTableRowAction은 useAdminModalStore를 구독하므로 StoreProvider 없이는
// 마운트 시점에 throw한다 — 테스트마다 새 store 인스턴스를 만들어 주입한다.
let testStore: AppStoreApi;

const renderAction = (props: Omit<ProductTableRowProps, "onRefreshed">) =>
  render(
    <StoreProvider store={testStore}>
      <ProductTableRowAction {...props} onRefreshed={onRefreshed} />
    </StoreProvider>,
  );

const createDeferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

const dialogButton = (name: string) =>
  within(screen.getByRole("alertdialog")).getByRole("button", { name });

describe("ProductTableRowAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    testStore = createAppStore();
  });

  it("softDeleted가 false면 복구/영구 삭제 버튼은 없다", () => {
    renderAction({ product: buildProduct(), softDeleted: false });

    expect(screen.queryByText("복구")).not.toBeInTheDocument();
    expect(screen.queryByText("영구 삭제")).not.toBeInTheDocument();
  });

  it("수정 버튼을 누르면 상품과 목록 갱신 callback으로 편집 모달을 연다", async () => {
    const user = userEvent.setup();
    const product = buildProduct();
    renderAction({ product, softDeleted: false });

    await user.click(screen.getByRole("button", { name: "상품 수정" }));

    expect(testStore.getState()).toMatchObject({
      adminModalType: "EDIT-PRODUCT",
      props: { product, onRefreshed },
    });
  });

  it("softDeleted가 true면 복구/영구 삭제 버튼을 렌더링한다", () => {
    renderAction({ product: buildProduct(), softDeleted: true });

    expect(screen.getByText("복구")).toBeInTheDocument();
    expect(screen.getByText("영구 삭제")).toBeInTheDocument();
  });

  it("복구 확인창은 되돌릴 수 있는 동작임을 알리고, 확인하면 restoreProduct를 호출한다", async () => {
    const user = userEvent.setup();
    vi.mocked(restoreProductAction).mockResolvedValue({
      success: true,
      data: { message: "상품이 성공적으로 복구되었습니다." },
    });

    renderAction({ product: buildProduct(), softDeleted: true });

    await user.click(screen.getByRole("button", { name: "복구" }));

    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent("봄맞이 청첩장");
    expect(dialog).toHaveTextContent("다시 삭제할 수 있습니다");

    await user.click(dialogButton("복구"));

    expect(restoreProductAction).toHaveBeenCalledWith(
      "507f1f77bcf86cd799439011",
    );
    expect(onRefreshed).toHaveBeenCalledOnce();
    expect(refreshMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("삭제 확인창은 휴지통 복구 가능을 알리고, 확인하면 deleteProduct를 호출한다", async () => {
    const user = userEvent.setup();
    vi.mocked(deleteProductAction).mockResolvedValue({
      success: true,
      data: { message: "상품이 성공적으로 삭제되었습니다." },
    });

    renderAction({ product: buildProduct(), softDeleted: false });

    await user.click(screen.getByRole("button", { name: "상품 삭제" }));

    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent("봄맞이 청첩장");
    expect(dialog).toHaveTextContent("휴지통에서 복구할 수 있습니다");

    await user.click(dialogButton("삭제"));

    expect(deleteProductAction).toHaveBeenCalledWith(
      "507f1f77bcf86cd799439011",
    );
    expect(onRefreshed).toHaveBeenCalledOnce();
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("삭제를 취소하면 deleteProduct를 호출하지 않는다", async () => {
    const user = userEvent.setup();
    renderAction({ product: buildProduct(), softDeleted: false });

    await user.click(screen.getByRole("button", { name: "상품 삭제" }));
    await user.click(dialogButton("취소"));

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(deleteProductAction).not.toHaveBeenCalled();
  });

  it("삭제에 실패하면 확인창을 열어둔 채 다시 시도할 수 있다", async () => {
    const user = userEvent.setup();
    vi.mocked(deleteProductAction).mockResolvedValue({
      success: false,
      error: { category: "INTERNAL", message: "삭제에 실패했습니다." },
    });

    renderAction({ product: buildProduct(), softDeleted: false });

    await user.click(screen.getByRole("button", { name: "상품 삭제" }));
    await user.click(dialogButton("삭제"));

    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(onRefreshed).not.toHaveBeenCalled();

    await user.click(dialogButton("삭제"));
    expect(deleteProductAction).toHaveBeenCalledTimes(2);
  });

  it("삭제가 진행되는 동안 확인 버튼을 다시 눌러도 deleteProduct를 중복 호출하지 않는다", async () => {
    const deferred = createDeferred<{
      success: true;
      data: { message: string };
    }>();
    vi.mocked(deleteProductAction).mockReturnValue(deferred.promise);
    const user = userEvent.setup();

    renderAction({ product: buildProduct(), softDeleted: false });

    await user.click(screen.getByRole("button", { name: "상품 삭제" }));
    await user.click(dialogButton("삭제"));
    await user.click(dialogButton("삭제 중..."));

    expect(deleteProductAction).toHaveBeenCalledTimes(1);

    await act(async () => {
      deferred.resolve({ success: true, data: { message: "삭제되었습니다." } });
    });
  });

  it("영구 삭제는 상품명을 정확히 입력해야 permanentlyDeleteProduct를 호출한다", async () => {
    const user = userEvent.setup();
    vi.mocked(permanentlyDeleteProductAction).mockResolvedValue({
      success: true,
      data: { message: "상품이 영구적으로 삭제되었습니다." },
    });

    renderAction({ product: buildProduct(), softDeleted: true });

    await user.click(screen.getByRole("button", { name: "영구 삭제" }));

    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      "복구할 수 없습니다",
    );
    expect(dialogButton("영구 삭제")).toBeDisabled();

    await user.type(
      screen.getByLabelText('확인을 위해 상품명 "봄맞이 청첩장"을 입력하세요'),
      "봄맞이 청첩장",
    );
    await user.click(dialogButton("영구 삭제"));

    expect(permanentlyDeleteProductAction).toHaveBeenCalledWith(
      "507f1f77bcf86cd799439011",
    );
    expect(onRefreshed).toHaveBeenCalledOnce();
    expect(refreshMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});
