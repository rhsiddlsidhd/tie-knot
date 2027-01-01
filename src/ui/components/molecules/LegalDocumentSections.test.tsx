import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { LegalDocumentSections } from "./LegalDocumentSections";

describe("LegalDocumentSections", () => {
  it("문단이 있는 조항은 level 3 제목과 모든 문단을 렌더한다", () => {
    render(
      <LegalDocumentSections
        sections={[
          { heading: "목적", paragraphs: ["첫 번째 문단", "두 번째 문단"] },
        ]}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 3, name: "목적" }),
    ).toBeInTheDocument();
    expect(screen.getByText("첫 번째 문단")).toBeInTheDocument();
    expect(screen.getByText("두 번째 문단")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("항목이 있는 조항은 목록으로 렌더한다", () => {
    render(
      <LegalDocumentSections
        sections={[{ heading: "수집 항목", items: ["이름", "이메일"] }]}
      />,
    );

    expect(screen.getByRole("list")).toBeInTheDocument();
    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(["이름", "이메일"]);
  });
});
