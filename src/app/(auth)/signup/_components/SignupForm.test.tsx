import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SignupForm } from "./SignupForm";

describe("SignupForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("약관에 모두 동의하기 전에는 제출 버튼이 비활성화된다", () => {
    render(<SignupForm action={vi.fn()} pending={false} state={null} />);

    expect(screen.getByRole("button", { name: "회원가입" })).toBeDisabled();
  });

  it("이용약관/개인정보 모두 동의하면 제출 버튼이 활성화되고, 제출 시 action이 호출된다", async () => {
    const action = vi.fn();
    const user = userEvent.setup();
    render(<SignupForm action={action} pending={false} state={null} />);

    await user.click(screen.getByRole("checkbox", { name: /이용약관/ }));
    await user.click(
      screen.getByRole("checkbox", { name: /개인정보 처리방침/ }),
    );

    const submitButton = screen.getByRole("button", { name: "회원가입" });
    expect(submitButton).toBeEnabled();

    await user.type(screen.getByLabelText("이름"), "홍길동");
    await user.type(screen.getByLabelText("이메일"), "a@b.com");
    await user.type(screen.getByLabelText("전화번호"), "010-1234-5678");
    await user.type(screen.getByLabelText("비밀번호"), "password1234");
    await user.type(screen.getByLabelText("비밀번호 확인"), "password1234");
    await user.click(submitButton);

    expect(action).toHaveBeenCalled();
  });

  it("로그인 페이지로 가는 링크를 보여준다", () => {
    render(<SignupForm action={vi.fn()} pending={false} state={null} />);

    expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("Google 버튼은 준비 중 상태로 비활성화되고 안내 문구를 보여준다", () => {
    render(<SignupForm action={vi.fn()} pending={false} state={null} />);

    expect(screen.getByRole("button", { name: /Google/ })).toBeDisabled();
    expect(
      screen.getByText(
        "소셜 계정 연동은 준비 중입니다. 이메일 계정을 이용해 주세요.",
      ),
    ).toBeInTheDocument();
  });

  const documents = [
    {
      title: "이용약관",
      checkboxName: "이용약관에 동의합니다 (필수)",
    },
    {
      title: "개인정보 처리방침",
      checkboxName: "개인정보 처리방침에 동의합니다 (필수)",
    },
  ];

  // 필수 입력을 모두 채워 두어야 열기 버튼이 폼을 제출할 때 action 호출로 드러난다.
  const fillForm = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.type(screen.getByLabelText("이름"), "홍길동");
    await user.type(screen.getByLabelText("이메일"), "a@b.com");
    await user.type(screen.getByLabelText("전화번호"), "010-1234-5678");
    await user.type(screen.getByLabelText("비밀번호"), "password1234");
    await user.type(screen.getByLabelText("비밀번호 확인"), "password1234");
  };

  const openAndCloseDocument = async (
    user: ReturnType<typeof userEvent.setup>,
    title: string,
  ) => {
    await user.click(screen.getByRole("button", { name: `${title} 보기` }));
    expect(screen.getByRole("dialog", { name: title })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  };

  it.each(documents)(
    "$title 문서를 열고 닫아도 입력값과 미동의 상태가 유지되고 제출되지 않는다",
    async ({ title, checkboxName }) => {
      const action = vi.fn();
      const user = userEvent.setup();
      render(<SignupForm action={action} pending={false} state={null} />);
      await fillForm(user);

      await openAndCloseDocument(user, title);

      expect(screen.getByLabelText("이메일")).toHaveValue("a@b.com");
      expect(
        screen.getByRole("checkbox", { name: checkboxName }),
      ).not.toBeChecked();
      expect(action).not.toHaveBeenCalled();
    },
  );

  it.each(documents)(
    "동의한 뒤 $title 문서를 열고 닫아도 입력값과 동의 상태가 유지되고 제출되지 않는다",
    async ({ title }) => {
      const action = vi.fn();
      const user = userEvent.setup();
      render(<SignupForm action={action} pending={false} state={null} />);
      await fillForm(user);
      for (const { checkboxName } of documents) {
        await user.click(screen.getByRole("checkbox", { name: checkboxName }));
      }

      await openAndCloseDocument(user, title);

      expect(screen.getByLabelText("이메일")).toHaveValue("a@b.com");
      for (const { checkboxName } of documents) {
        expect(
          screen.getByRole("checkbox", { name: checkboxName }),
        ).toBeChecked();
      }
      expect(action).not.toHaveBeenCalled();
    },
  );

  it('빈 앵커(href="#") 링크가 더 이상 남아있지 않다', () => {
    const { container } = render(
      <SignupForm action={vi.fn()} pending={false} state={null} />,
    );

    expect(container.querySelectorAll('a[href="#"]')).toHaveLength(0);
  });
});
