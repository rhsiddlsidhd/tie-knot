import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProductFeatures } from "./ProductFeatures";

describe("ProductFeatures", () => {
  it("주요 옵션 없이 상세 정보만 보여준다", () => {
    render(<ProductFeatures images={[]} />);

    expect(
      screen.getByRole("heading", { name: "상세 정보" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("주요 옵션")).not.toBeInTheDocument();
  });

  it("상세 이미지가 없으면 안내 문구를 보여준다", () => {
    render(<ProductFeatures images={[]} />);

    expect(
      screen.getByText("상세 이미지가 아직 등록되지 않았습니다."),
    ).toBeInTheDocument();
  });

  it("이미지가 노출 개수 이하이면 더보기 버튼을 렌더링하지 않는다", () => {
    render(<ProductFeatures images={["/images/detail-1.jpg"]} />);

    expect(screen.getByAltText("상세 이미지 1")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "더보기" }),
    ).not.toBeInTheDocument();
  });

  it("이미지가 노출 개수보다 많으면 더보기 버튼으로 나머지 이미지를 펼친다", async () => {
    const user = userEvent.setup();
    render(
      <ProductFeatures
        images={[
          "/images/detail-1.jpg",
          "/images/detail-2.jpg",
          "/images/detail-3.jpg",
        ]}
      />,
    );

    expect(screen.getByAltText("상세 이미지 1")).toBeInTheDocument();
    expect(screen.queryByAltText("상세 이미지 2")).not.toBeInTheDocument();

    const toggleButton = screen.getByRole("button", { name: "더보기" });
    expect(toggleButton).toHaveAttribute("aria-expanded", "false");

    await user.click(toggleButton);

    expect(screen.getByAltText("상세 이미지 2")).toBeInTheDocument();
    expect(screen.getByAltText("상세 이미지 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "접기" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });
});
