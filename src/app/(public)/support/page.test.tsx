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
      expect(screen.getByText(faq.question)).toBeInTheDocument();
    }
  });

  it("FAQ 질문을 클릭하면 답변을 펼쳐 보여준다", async () => {
    const user = userEvent.setup();
    const [firstFaq] = MOCK_FAQS;
    render(<Page />);

    expect(screen.queryByText(firstFaq.answer)).not.toBeInTheDocument();

    await user.click(screen.getByText(firstFaq.question));

    expect(await screen.findByText(firstFaq.answer)).toBeInTheDocument();
  });
});
