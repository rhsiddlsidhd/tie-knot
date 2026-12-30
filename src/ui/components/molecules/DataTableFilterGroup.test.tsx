import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataTableFilterGroup } from "@/ui/components/molecules/DataTableFilterGroup";

const statusFilter = {
  param: "status",
  label: "주문 상태",
  options: [{ label: "결제 완료", value: "paid" }],
};

const filters = [
  statusFilter,
  {
    param: "role",
    label: "역할",
    options: [{ label: "관리자", value: "ADMIN" }],
  },
];

describe("DataTableFilterGroup", () => {
  it("필터마다 선택 상자를 표시하고 현재 값을 보여준다", () => {
    render(
      <DataTableFilterGroup
        filters={filters}
        values={{ status: "paid", role: null }}
        onFilterChange={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("combobox", { name: "주문 상태" }),
    ).toHaveTextContent("결제 완료");
    expect(screen.getByRole("combobox", { name: "역할" })).toHaveTextContent(
      "전체",
    );
  });

  it("값을 고르면 해당 필터의 param과 값을, 전체를 고르면 null을 전달한다", async () => {
    const user = userEvent.setup();
    const onFilterChange = vi.fn();
    render(
      <DataTableFilterGroup
        filters={filters}
        values={{ status: "paid", role: null }}
        onFilterChange={onFilterChange}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "역할" }));
    await user.click(await screen.findByRole("option", { name: "관리자" }));
    expect(onFilterChange).toHaveBeenLastCalledWith("role", "ADMIN");

    await user.click(screen.getByRole("combobox", { name: "주문 상태" }));
    await user.click(await screen.findByRole("option", { name: "전체" }));
    expect(onFilterChange).toHaveBeenLastCalledWith("status", null);
    expect(onFilterChange).toHaveBeenCalledTimes(2);
  });

  it("허용되지 않은 값은 전체로 표시하고 같은 값을 다시 고르면 전달하지 않는다", async () => {
    const user = userEvent.setup();
    const onFilterChange = vi.fn();
    render(
      <DataTableFilterGroup
        filters={[statusFilter]}
        values={{ status: "shipping" }}
        onFilterChange={onFilterChange}
      />,
    );

    const filter = screen.getByRole("combobox", { name: "주문 상태" });
    expect(filter).toHaveTextContent("전체");

    await user.click(filter);
    await user.click(await screen.findByRole("option", { name: "전체" }));
    expect(onFilterChange).not.toHaveBeenCalled();
  });

  it("필터가 없으면 빈 영역도 그리지 않는다", () => {
    const { container } = render(
      <DataTableFilterGroup
        filters={[]}
        values={{}}
        onFilterChange={vi.fn()}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("선택지가 없는 필터는 비활성화한다", () => {
    render(
      <DataTableFilterGroup
        filters={[{ param: "status", label: "주문 상태", options: [] }]}
        values={{}}
        onFilterChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("combobox", { name: "주문 상태" })).toBeDisabled();
  });
});
