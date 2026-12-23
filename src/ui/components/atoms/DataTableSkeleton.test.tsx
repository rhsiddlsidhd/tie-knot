import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DataTableSkeleton } from "@/ui/components/atoms/DataTableSkeleton";

describe("DataTableSkeleton", () => {
  it("열 제목과 불러오는 중인 body를 보여준다", () => {
    render(<DataTableSkeleton headings={["상품", "작성자", "관리"]} />);

    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["상품", "작성자", "관리"]);
    expect(screen.getByLabelText("목록 불러오는 중")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("열 수만큼 칸을 채운 자리표시 행 5개를 보여준다", () => {
    render(<DataTableSkeleton headings={["상품", "작성자"]} />);

    const rows = within(screen.getByLabelText("목록 불러오는 중")).getAllByRole(
      "row",
    );
    expect(rows).toHaveLength(5);
    rows.forEach((row) =>
      expect(within(row).getAllByRole("cell")).toHaveLength(2),
    );
  });

  it("같은 제목의 열이 있어도 각 열을 그린다", () => {
    render(<DataTableSkeleton headings={["관리", "관리"]} />);

    expect(screen.getAllByRole("columnheader", { name: "관리" })).toHaveLength(
      2,
    );
  });
});
