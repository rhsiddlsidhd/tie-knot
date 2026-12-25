import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InvitationHero } from "./InvitationHero";

const baseProps = {
  groomName: "김철수",
  brideName: "이영희",
  weddingDate: new Date("2026-11-01T05:00:00.000Z"),
  venueName: "그랜드홀",
  address: "서울시 강남구",
  thumbnailImage: "/hero.jpg",
};

describe("InvitationHero", () => {
  it("신랑/신부 이름과 예식 일시·장소를 렌더링한다", () => {
    render(<InvitationHero {...baseProps} addressDetail="3층" />);

    // groomName/brideName은 "&" 텍스트와 같은 부모(h1) 아래 형제 텍스트 노드로
    // 섞여 있어, 소속 element의 정확한 textContent가 "김철수"가 아니라
    // "김철수 & 이영희"가 된다 — getByText 정확 일치 대신 heading의 textContent
    // 포함 여부로 검증한다.
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent(baseProps.groomName);
    expect(heading).toHaveTextContent(baseProps.brideName);

    expect(screen.getByText(baseProps.venueName)).toBeInTheDocument();
    expect(screen.getByText(baseProps.address)).toBeInTheDocument();
    expect(screen.getByText("3층")).toBeInTheDocument();

    expect(
      screen.getByText("2026. 11. 01 일요일 오후 2시"),
    ).toBeInTheDocument();
  });

  it("예식 시각의 분이 0이 아니면 분까지 표시한다", () => {
    render(
      <InvitationHero
        {...baseProps}
        weddingDate={new Date("2026-11-01T09:30:00.000Z")}
      />,
    );

    expect(
      screen.getByText("2026. 11. 01 일요일 오후 6시 30분"),
    ).toBeInTheDocument();
  });

  it("주소 상세가 없으면 상세 주소를 렌더링하지 않는다", () => {
    render(<InvitationHero {...baseProps} />);

    expect(screen.getByText(baseProps.address)).toBeInTheDocument();
    expect(screen.queryByText("3층")).not.toBeInTheDocument();
  });
});
