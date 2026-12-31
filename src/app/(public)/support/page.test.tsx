import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Page from "./page";
import { MOCK_FAQS } from "./_constants/faqs";

describe("고객센터 페이지", () => {
  it("고객센터 제목과 안내 문구를 렌더링한다", () => {
    render(<Page />);

    expect(
      screen.getByRole("heading", { name: "고객센터" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("자주 묻는 질문을 확인하거나 1:1 문의를 남겨주세요."),
    ).toBeInTheDocument();
  });

  it("FAQ 질문 목록을 렌더링한다", () => {
    render(<Page />);

    for (const faq of MOCK_FAQS) {
      expect(
        screen.getByRole("heading", { level: 3, name: faq.question }),
      ).toBeInTheDocument();
    }
  });

  it("펼치기 전에도 모든 답변이 문서에 있고 보이지 않는다", () => {
    render(<Page />);

    for (const faq of MOCK_FAQS) {
      const answer = screen.getByText(faq.answer);
      expect(answer).toBeInTheDocument();
      expect(answer).not.toBeVisible();
    }
  });

  it("FAQ 질문을 누르면 답변이 보이고 다시 누르면 보이지 않는다", async () => {
    const user = userEvent.setup();
    const [firstFaq] = MOCK_FAQS;
    render(<Page />);
    const question = screen.getByText(firstFaq.question);
    const answer = screen.getByText(firstFaq.answer);

    await user.click(question);
    expect(answer).toBeVisible();

    await user.click(question);
    expect(answer).not.toBeVisible();
  });

  // jsdom은 name 묶음의 배타 열림을 구현하지 않아 속성 공유로 확인한다.
  it("하나만 열리도록 모든 FAQ 항목이 같은 name을 공유한다", () => {
    render(<Page />);

    const names = MOCK_FAQS.map((faq) =>
      screen.getByText(faq.answer).closest("details")?.getAttribute("name"),
    );

    expect(names[0]).toBeTruthy();
    expect(new Set(names).size).toBe(1);
  });
});
