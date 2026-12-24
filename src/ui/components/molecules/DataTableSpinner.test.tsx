import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DataTableSpinner } from "@/ui/components/molecules/DataTableSpinner";

const columns = [
  { key: "product", label: "상품", sort: null, width: 200 },
  { key: "author", label: "작성자", sort: null, width: 100 },
] as const;

describe("DataTableSpinner", () => {
  it("열 제목을 유지하고 body를 불러오는 중으로 알린다", () => {
    render(
      <DataTableSpinner
        columns={columns}
        hasActions
        sortState={null}
        onSort={vi.fn()}
      />,
    );

    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["상품", "작성자", "관리"]);
    expect(screen.getByLabelText("목록 불러오는 중")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it.each([
    { hasActions: false, colSpan: "2" },
    { hasActions: true, colSpan: "3" },
  ])(
    "관리 열이 $hasActions이면 body를 $colSpan열을 합친 한 칸으로 채운다",
    ({ hasActions, colSpan }) => {
      render(
        <DataTableSpinner
          columns={columns}
          hasActions={hasActions}
          sortState={null}
          onSort={vi.fn()}
        />,
      );

      expect(
        within(screen.getByLabelText("목록 불러오는 중")).getByRole("cell"),
      ).toHaveAttribute("colspan", colSpan);
    },
  );
});
