import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { INVITATION_CATEGORY } from "@/domain/product-category";
import { BasicInfoSlide } from "./BasicInfoSlide";

const renderSlide = (
  overrides: Partial<Parameters<typeof BasicInfoSlide>[0]> = {},
) => {
  const dispatch = vi.fn();
  const onNext = vi.fn();
  render(
    <BasicInfoSlide
      state={null}
      category={INVITATION_CATEGORY}
      subCategory=""
      productType=""
      theme="default"
      isMobileInvitation
      dispatch={dispatch}
      onNext={onNext}
      {...overrides}
    />,
  );

  return { dispatch, onNext };
};

describe("BasicInfoSlide", () => {
  it("상품명과 설명 입력을 필수로 요구한다", () => {
    renderSlide();

    expect(screen.getByLabelText(/상품명/)).toBeRequired();
    expect(screen.getByLabelText(/상품 설명/)).toBeRequired();
  });

  it("모바일 청첩장이면 테마 선택을 노출한다", () => {
    renderSlide();

    expect(screen.getByText("테마")).toBeInTheDocument();
  });

  it("실물 상품이면 테마 선택을 감춘다", () => {
    renderSlide({ isMobileInvitation: false, category: "favor" });

    expect(screen.queryByText("테마")).not.toBeInTheDocument();
  });

  it("스텝 오류 메시지를 서브 카테고리 아래 표시한다", () => {
    renderSlide({ stepError: "서브 카테고리를 선택해주세요." });

    expect(
      screen.getByText("서브 카테고리를 선택해주세요."),
    ).toBeInTheDocument();
  });

  it("상품 종류는 기본값 없이 필수로 고르게 하고 바꿀 수 없다고 안내한다", () => {
    renderSlide();

    const productType = screen.getByRole("combobox", { name: "상품 종류" });
    expect(productType).toHaveTextContent("상품 종류를 선택하세요");
    expect(productType).toBeRequired();
    expect(
      screen.getByText("상품 종류는 등록한 뒤에는 바꿀 수 없습니다."),
    ).toBeInTheDocument();
  });

  it("상품 종류를 고르면 선택을 알린다", async () => {
    const user = userEvent.setup();
    const { dispatch } = renderSlide();

    await user.click(screen.getByRole("combobox", { name: "상품 종류" }));
    await user.click(await screen.findByRole("option", { name: "실물 상품" }));

    expect(dispatch).toHaveBeenCalledWith({
      type: "CHANGE_PRODUCT_TYPE",
      payload: "physical",
    });
  });

  it("서브 카테고리를 고른 뒤의 조합 오류는 상품 종류 아래에만 표시한다", () => {
    renderSlide({
      subCategory: "mobile-wedding-invitation",
      productType: "physical",
      stepError: "모바일 청첩장은 디지털 상품만 선택할 수 있습니다.",
    });

    const errors = screen.getAllByText(
      "모바일 청첩장은 디지털 상품만 선택할 수 있습니다.",
    );
    expect(errors).toHaveLength(1);
    expect(errors[0]?.closest('[data-slot="field"]')).toContainElement(
      screen.getByRole("combobox", { name: "상품 종류" }),
    );
  });

  it("다음 버튼을 누르면 onNext를 호출한다", async () => {
    const user = userEvent.setup();
    const { onNext } = renderSlide();

    await user.click(screen.getByRole("button", { name: "다음: 가격 정보" }));

    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
