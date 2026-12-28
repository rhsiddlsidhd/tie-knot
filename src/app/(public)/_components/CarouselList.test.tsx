import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CarouselItem } from "@/ui/components/ui/carousel";
import { CarouselList } from "./CarouselList";

describe("CarouselList", () => {
  it("label을 이름으로 한 영역 안에 항목을 순서대로 보여준다", () => {
    render(
      <CarouselList label="추천 도서">
        <CarouselItem>첫번째</CarouselItem>
        <CarouselItem>두번째</CarouselItem>
        <CarouselItem>세번째</CarouselItem>
      </CarouselList>,
    );

    expect(
      screen.getByRole("region", { name: "추천 도서" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("group").map((item) => item.textContent),
    ).toEqual(["첫번째", "두번째", "세번째"]);
  });
});
