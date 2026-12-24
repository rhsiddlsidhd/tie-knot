import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DataTableSpinner } from "@/ui/components/atoms/DataTableSpinner";

describe("DataTableSpinner", () => {
  it("열 제목을 유지하고 body를 불러오는 중으로 알린다", () => {
    render(<DataTableSpinner headings={["상품", "작성자", "관리"]} />);

    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["상품", "작성자", "관리"]);
    expect(screen.getByLabelText("목록 불러오는 중")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("body는 모든 열을 합친 한 칸으로 채운다", () => {
    render(<DataTableSpinner headings={["상품", "작성자"]} />);

    expect(
      within(screen.getByLabelText("목록 불러오는 중")).getByRole("cell"),
    ).toHaveAttribute("colspan", "2");
  });
});
