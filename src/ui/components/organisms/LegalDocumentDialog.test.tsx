import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { LegalDocumentDialog } from "./LegalDocumentDialog";

const documents = [
  {
    kind: "terms",
    title: "이용약관",
    firstHeading: "제1조 (목적)",
    bodyText: /모바일 청첩장 및 관련 상품·서비스/,
  },
  {
    kind: "privacy",
    title: "개인정보 처리방침",
    firstHeading: "1. 수집하는 개인정보 항목",
    bodyText: "회원가입: 이름, 이메일, 전화번호, 비밀번호(암호화 저장)",
  },
] as const;

const openDialog = async (kind: "terms" | "privacy") => {
  const user = userEvent.setup();
  render(<LegalDocumentDialog kind={kind}>열기</LegalDocumentDialog>);
  await user.click(screen.getByRole("button", { name: "열기" }));
  return user;
};

describe.each(documents)(
  "LegalDocumentDialog ($kind)",
  ({ kind, title, firstHeading, bodyText }) => {
    it("열면 문서 제목이 이름이고 시행일이 설명인 dialog를 보여준다", async () => {
      await openDialog(kind);

      const dialog = screen.getByRole("dialog", { name: title });
      expect(dialog).toHaveAccessibleDescription("시행일: 2026-08-21");
    });

    it("열면 해당 문서의 본문을 보여준다", async () => {
      await openDialog(kind);

      const dialog = screen.getByRole("dialog");
      expect(
        within(dialog).getByRole("heading", { name: firstHeading }),
      ).toBeInTheDocument();
      expect(within(dialog).getByText(bodyText)).toBeInTheDocument();
    });

    it("모달 안에 level 1 제목을 두지 않는다", async () => {
      await openDialog(kind);

      const dialog = screen.getByRole("dialog");
      expect(
        within(dialog).queryByRole("heading", { level: 1 }),
      ).not.toBeInTheDocument();
    });

    it("문서 제목으로 이름 붙은 본문 스크롤 영역에 Tab으로 포커스할 수 있다", async () => {
      const user = await openDialog(kind);

      const region = screen.getByRole("region", { name: title });
      for (let count = 0; count < 5; count++) {
        if (document.activeElement === region) break;
        await user.tab();
      }

      expect(region).toHaveFocus();
      expect(region).toHaveAttribute("tabindex", "0");
      expect(
        within(region).getByRole("heading", { name: firstHeading }),
      ).toBeInTheDocument();
    });
  },
);
