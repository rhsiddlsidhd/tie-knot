import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import useSWR from "swr";
import { cache } from "swr/_internal";
import type { Product } from "@/domain/product";
import type { PremiumFeature } from "@/domain/premium-feature";

const { usePremiumFeatureMock, routerPushMock } = vi.hoisted(() => ({
  usePremiumFeatureMock: vi.fn(),
  routerPushMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushMock }),
}));
vi.mock("@/server/actions/update-product-action", () => ({
  updateProductAction: vi.fn(),
}));
vi.mock("@/client/hooks/usePremiumFeature", () => ({
  usePremiumFeature: usePremiumFeatureMock,
}));
vi.mock("sonner", () => ({
  toast: { message: vi.fn(), error: vi.fn() },
}));
vi.mock("@/client/integrations/cloudinary/CloudinaryWidget", () => ({
  CloudinaryWidget: ({
    children,
    folder,
    onUpload,
  }: {
    children: (controls: {
      isLoading: boolean;
      open: () => void;
    }) => React.ReactNode;
    folder: string;
    onUpload: (url: string) => void;
  }) =>
    children({
      isLoading: false,
      open: () => onUpload(`https://res.cloudinary.com/demo/${folder}.jpg`),
    }),
}));

import { updateProductAction } from "@/server/actions/update-product-action";
import { toast } from "sonner";
import { ProductEditForm } from "./ProductEditForm";

const buildFeature = (overrides?: Partial<PremiumFeature>): PremiumFeature => ({
  id: "feature-1",
  code: "GUESTBOOK",
  label: "방명록",
  description: "방명록 기능",
  additionalPrice: 3000,
  isActive: true,
  createdAt: new Date("2026-08-01T00:00:00.000Z").toISOString(),
  ...overrides,
});

const buildProduct = (overrides?: Partial<Product>): Product => ({
  id: "product-1",
  title: "봄맞이 청첩장",
  description: "봄 느낌 가득한 모바일 청첩장입니다.",
  thumbnail: "https://res.cloudinary.com/demo/thumb.jpg",
  price: 29000,
  productType: "digital",
  category: "invitation",
  subCategory: "mobile-wedding-invitation",
  isPremium: false,
  featureIds: [],
  isFeatured: false,
  priority: 0,
  likesCount: 0,
  views: 0,
  salesCount: 0,
  discount: { discountType: "rate", value: 0 },
  status: "active",
  images: ["https://res.cloudinary.com/demo/img1.jpg"],
  minQuantity: 1,
  maxQuantity: 100,
  ratingAverage: 0,
  ratingCount: 0,
  theme: "default",
  isLiked: false,
  discountedPrice: 29000,
  createdAt: new Date("2026-08-01T00:00:00.000Z").toISOString(),
  updatedAt: new Date("2026-08-01T00:00:00.000Z").toISOString(),
  deletedAt: null,
  ...overrides,
});

const renderForm = (product: Product) =>
  render(<ProductEditForm product={product} />);

describe("ProductEditForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    usePremiumFeatureMock.mockReturnValue({
      premiumFeatures: [],
      loading: false,
    });
  });

  it("프리미엄 기능 목록을 불러오는 중이면 폼 대신 스피너를 렌더링한다", () => {
    usePremiumFeatureMock.mockReturnValue({
      premiumFeatures: [],
      loading: true,
    });

    renderForm(buildProduct());

    expect(screen.queryByLabelText(/상품명/)).not.toBeInTheDocument();
  });

  it("로딩이 끝나면 상품 값을 각 필드의 기본값으로 렌더링한다", () => {
    const { container } = renderForm(buildProduct());

    expect(screen.getByLabelText(/상품명/)).toHaveValue("봄맞이 청첩장");
    expect(screen.getByLabelText(/상품 설명/)).toHaveValue(
      "봄 느낌 가득한 모바일 청첩장입니다.",
    );
    expect(screen.getByLabelText(/기본 가격/)).toHaveValue(29000);
    expect(screen.getByLabelText("할인")).toHaveValue(0);
    expect(
      screen.getByRole("combobox", { name: "할인 방식" }),
    ).toBeInTheDocument();
    expect(
      container.querySelectorAll('[name="discount.discountType"]'),
    ).toHaveLength(1);
  });

  it("실물 상품의 카테고리 선택지에는 초대장이 없다", async () => {
    const user = userEvent.setup();
    renderForm(
      buildProduct({
        productType: "physical",
        category: "favor",
        subCategory: "candle",
      }),
    );

    await user.click(
      screen.getByRole("combobox", { name: /카테고리\(대분류\)/ }),
    );

    expect(screen.getByRole("option", { name: "답례품" })).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "초대장" }),
    ).not.toBeInTheDocument();
  });

  it("디지털 상품은 모든 카테고리를 고를 수 있다", async () => {
    const user = userEvent.setup();
    renderForm(buildProduct());

    await user.click(
      screen.getByRole("combobox", { name: /카테고리\(대분류\)/ }),
    );

    expect(screen.getAllByRole("option")).toHaveLength(5);
  });

  it("상품 종류는 읽기 전용으로 보여주고 제출하지 않는다", () => {
    const { container } = renderForm(buildProduct());

    const productType = screen.getByLabelText("상품 종류");
    expect(productType).toHaveValue("디지털 상품");
    expect(productType).toHaveAttribute("readonly");
    expect(container.querySelector('[name="productType"]')).toBeNull();
  });

  it("모바일 청첩장이 아닌 디지털 상품은 테마를 보여주지 않는다", () => {
    renderForm(
      buildProduct({ category: "ceremony", subCategory: "program-book" }),
    );

    expect(screen.queryByText("테마")).not.toBeInTheDocument();
  });

  it("모바일 청첩장이 아닌 디지털 상품은 상세 이미지를 필수로 표시한다", () => {
    renderForm(
      buildProduct({ category: "ceremony", subCategory: "program-book" }),
    );

    expect(
      screen.getByText("상세 이미지").querySelector("svg"),
    ).toBeInTheDocument();
  });

  it("취소 링크는 상품 목록으로 이동한다", () => {
    renderForm(buildProduct());

    expect(screen.getByRole("link", { name: "취소" })).toHaveAttribute(
      "href",
      "/admin/products",
    );
  });

  it("프리미엄 스위치를 켜면 기능 체크박스가 나타나고, 선택하면 featureIds hidden input이 추가된다", async () => {
    usePremiumFeatureMock.mockReturnValue({
      premiumFeatures: [buildFeature()],
      loading: false,
    });
    const user = userEvent.setup();
    const { container } = renderForm(buildProduct());

    await user.click(screen.getByRole("switch", { name: /프리미엄 상품/ }));
    expect(screen.getByText("프리미엄 기능 선택")).toBeInTheDocument();

    await user.click(screen.getByLabelText("방명록"));

    expect(
      container.querySelector('input[name="featureIds"][value="feature-1"]'),
    ).not.toBeNull();

    await user.click(screen.getByLabelText("방명록"));

    expect(
      container.querySelector('input[name="featureIds"][value="feature-1"]'),
    ).toBeNull();
  });

  it("무제한 체크박스를 켜면 최대 수량 입력이 비활성 표시로 바뀌고 hidden 값이 0이 된다", async () => {
    const user = userEvent.setup();
    const { container } = renderForm(buildProduct({ maxQuantity: 50 }));

    await user.click(screen.getByLabelText("무제한"));

    expect(screen.getByPlaceholderText("무제한")).toBeDisabled();
    const hidden = container.querySelector(
      'input[name="maxQuantity"]',
    ) as HTMLInputElement;
    expect(hidden.value).toBe("0");

    await user.click(screen.getByLabelText("무제한"));

    expect(screen.getByLabelText(/최대 구매 수량/)).toBeInTheDocument();
  });

  it("필드 에러가 있으면 각 필드 아래에 에러 메시지를 렌더링하고 페이지에 머문다", async () => {
    vi.mocked(updateProductAction).mockResolvedValue({
      success: false,
      error: {
        status: 400,
        message: "입력값을 확인해주세요",
        errors: { title: ["상품명을 입력해주세요."] },
      },
    });
    const user = userEvent.setup();
    renderForm(buildProduct());

    await user.click(screen.getByRole("button", { name: "상품 수정" }));

    expect(
      await screen.findByText("상품명을 입력해주세요."),
    ).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expect(routerPushMock).not.toHaveBeenCalled();
  });

  it("수정에 성공하면 성공 메시지를 표시하고 상품 목록으로 돌아간다", async () => {
    vi.mocked(updateProductAction).mockResolvedValue({
      success: true,
      data: { message: "상품이 수정되었습니다." },
    });
    const user = userEvent.setup();
    renderForm(buildProduct());

    await user.click(screen.getByRole("button", { name: "상품 수정" }));

    await waitFor(() =>
      expect(routerPushMock).toHaveBeenCalledExactlyOnceWith("/admin/products"),
    );
    expect(toast.message).toHaveBeenCalledWith("상품이 수정되었습니다.");
  });

  it("수정에 성공하면 목록으로 돌아가기 전에 이전 상품 목록의 캐시를 비운다", async () => {
    const { result, unmount } = renderHook(() =>
      useSWR("/api/admin/products?page=1", () => "이전 목록"),
    );
    await waitFor(() => expect(result.current.data).toBe("이전 목록"));
    unmount();
    let cachedListOnPush: unknown = "이동하지 않음";
    routerPushMock.mockImplementationOnce(() => {
      cachedListOnPush = cache.get("/api/admin/products?page=1")?.data;
    });
    vi.mocked(updateProductAction).mockResolvedValue({
      success: true,
      data: { message: "상품이 수정되었습니다." },
    });
    const user = userEvent.setup();
    renderForm(buildProduct());

    await user.click(screen.getByRole("button", { name: "상품 수정" }));

    await waitFor(() => expect(routerPushMock).toHaveBeenCalledOnce());
    expect(cachedListOnPush).toBeUndefined();
  });

  it("필드 에러 없는 실패면 에러 메시지를 표시하고 페이지에 머문다", async () => {
    vi.mocked(updateProductAction).mockResolvedValue({
      success: false,
      error: {
        status: 500,
        message: "알 수 없는 오류가 발생했습니다.",
      },
    });
    const user = userEvent.setup();
    renderForm(buildProduct());

    await user.click(screen.getByRole("button", { name: "상품 수정" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "알 수 없는 오류가 발생했습니다.",
      ),
    );
    expect(routerPushMock).not.toHaveBeenCalled();
  });
});
