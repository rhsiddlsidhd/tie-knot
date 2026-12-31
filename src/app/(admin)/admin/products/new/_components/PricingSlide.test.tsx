import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PricingSlide } from "./PricingSlide";

const renderSlide = (
  overrides: Partial<Parameters<typeof PricingSlide>[0]> = {},
) => {
  const dispatch = vi.fn();
  const onNext = vi.fn();
  const onPrevious = vi.fn();
  render(
    <PricingSlide
      state={null}
      priceInputError={null}
      dispatch={dispatch}
      onPrevious={onPrevious}
      onNext={onNext}
      {...overrides}
    />,
  );

  return { dispatch, onNext, onPrevious };
};

describe("PricingSlide", () => {
  it("프리미엄 상품 스위치를 보여주지 않는다", () => {
    renderSlide();

    expect(screen.getByLabelText(/기본 가격/)).toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    expect(screen.queryByText(/프리미엄/)).not.toBeInTheDocument();
  });

  it("가격 입력 오류를 그대로 보여준다", () => {
    renderSlide({ priceInputError: "가격은 원 단위 정수로 입력해주세요." });

    expect(
      screen.getByText("가격은 원 단위 정수로 입력해주세요."),
    ).toBeInTheDocument();
  });

  it("이전·다음 버튼이 각각의 핸들러를 호출한다", async () => {
    const user = userEvent.setup();
    const { onPrevious, onNext } = renderSlide();

    await user.click(screen.getByRole("button", { name: "이전: 기본 정보" }));
    await user.click(screen.getByRole("button", { name: "다음: 노출 설정" }));

    expect(onPrevious).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
