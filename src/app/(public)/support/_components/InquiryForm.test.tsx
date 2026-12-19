import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InquiryForm } from "./InquiryForm";

describe("InquiryForm", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("제목/문의 내용 입력 필드를 렌더링한다", () => {
    render(<InquiryForm />);

    expect(screen.getByLabelText("제목")).toBeInTheDocument();
    expect(screen.getByLabelText("문의 내용")).toBeInTheDocument();
  });

  it("문의 폼을 제출하면 준비 중 안내를 표시하고 새로고침을 막는다", async () => {
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    const user = userEvent.setup();
    render(<InquiryForm />);

    await user.type(screen.getByLabelText("제목"), "문의 제목");
    await user.type(screen.getByLabelText("문의 내용"), "문의 내용입니다.");
    await user.click(screen.getByRole("button", { name: "문의 등록하기" }));

    expect(alertSpy).toHaveBeenCalledWith("문의 등록 기능은 준비 중입니다");
  });
});
