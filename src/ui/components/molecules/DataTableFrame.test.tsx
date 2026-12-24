import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DataTableFrame } from "@/ui/components/molecules/DataTableFrame";

const columns = [
  { key: "name", label: "이름", sort: "name", width: 200 },
  { key: "memo", label: "메모", sort: null, width: 120 },
] as const;

describe("DataTableFrame", () => {
  it("열 제목과 넘겨받은 body를 한 표에 표시한다", () => {
    render(
      <DataTableFrame
        columns={columns}
        hasActions={false}
        sortState={null}
        onSort={vi.fn()}
      >
        <tbody aria-label="본문" />
      </DataTableFrame>,
    );

    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["이름", "메모"]);
    expect(screen.getByRole("table")).toContainElement(
      screen.getByLabelText("본문"),
    );
  });

  it("작업이 있으면 마지막에 관리 열을 둔다", () => {
    render(
      <DataTableFrame
        columns={columns}
        hasActions
        sortState={null}
        onSort={vi.fn()}
      >
        <tbody />
      </DataTableFrame>,
    );

    expect(screen.getAllByRole("columnheader").at(-1)).toHaveTextContent(
      "관리",
    );
  });

  it("정렬 방향을 표시하고 정렬 버튼을 누르면 정렬 키를 전달한다", async () => {
    const onSort = vi.fn();
    render(
      <DataTableFrame
        columns={columns}
        hasActions={false}
        sortState={{ key: "name", direction: "asc" }}
        onSort={onSort}
      >
        <tbody />
      </DataTableFrame>,
    );

    expect(screen.getAllByRole("columnheader")[0]).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    await userEvent.click(screen.getByRole("button", { name: "이름 정렬" }));

    expect(onSort).toHaveBeenCalledExactlyOnceWith("name");
  });
});
