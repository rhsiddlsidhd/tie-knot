import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { DataTableToolbar } from "@/ui/components/organisms/DataTableToolbar";

const filters = [
  {
    param: "status",
    label: "상태 필터",
    options: [{ label: "활성", value: "active" }],
  },
];

const renderToolbar = (
  props: Partial<ComponentProps<typeof DataTableToolbar>> = {},
) => {
  const onSearch = vi.fn();
  const onFilterChange = vi.fn();
  render(
    <DataTableToolbar
      searchField={{ label: "이름 검색", placeholder: "이름" }}
      searchQuery=""
      filterValues={{ status: null }}
      onSearch={onSearch}
      onFilterChange={onFilterChange}
      {...props}
    />,
  );
  return { onSearch, onFilterChange };
};

describe("DataTableToolbar", () => {
  it("필터 정의마다 현재 값을 고른 선택 상자와 현재 검색어를 보여준다", () => {
    renderToolbar({
      filters,
      searchQuery: "청첩",
      filterValues: { status: "active" },
    });

    expect(
      screen.getByRole("combobox", { name: "상태 필터" }),
    ).toHaveTextContent("활성");
    expect(screen.getByLabelText("이름 검색")).toHaveValue("청첩");
    expect(screen.getByPlaceholderText("이름")).toBeVisible();
  });

  it("필터 값을 고르면 필터 이름과 고른 값을 전달한다", async () => {
    const { onFilterChange } = renderToolbar({ filters });
    const user = userEvent.setup();

    await user.click(screen.getByRole("combobox", { name: "상태 필터" }));
    await user.click(await screen.findByRole("option", { name: "활성" }));

    expect(onFilterChange).toHaveBeenCalledExactlyOnceWith("status", "active");
  });

  it.each([{ filters: undefined }, { filters: [] }])(
    "필터 정의가 없으면 선택 상자를 그리지 않는다 ($filters)",
    ({ filters: emptyFilters }) => {
      renderToolbar({ filters: emptyFilters });

      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    },
  );

  it("검색 옵션을 Enter로 지정하면 Enter에서 검색어를 전달한다", async () => {
    const { onSearch } = renderToolbar({
      searchQuery: "청첩",
      searchField: { label: "이름 검색", options: { trigger: "enter" } },
    });
    const input = screen.getByRole("searchbox", { name: "이름 검색" });
    const user = userEvent.setup();

    await user.clear(input);
    await user.type(input, "카드");
    expect(onSearch).not.toHaveBeenCalled();

    await user.keyboard("{Enter}");
    expect(onSearch).toHaveBeenCalledExactlyOnceWith("카드");
  });
});
