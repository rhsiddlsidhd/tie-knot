import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataTableToolbar } from "@/ui/components/molecules/DataTableToolbar";

const options = [{ label: "결제 완료", value: "paid" }];

describe("DataTableToolbar", () => {
  it("유효하지 않은 값은 전체로 표시하고 필터 변경 시 선택값을 전달한다", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <DataTableToolbar
        filterLabel="주문 상태"
        options={options}
        value="shipping"
        onValueChange={onValueChange}
      />,
    );

    const filter = screen.getByRole("combobox", { name: "주문 상태" });
    expect(filter).toHaveTextContent("전체");
    expect(onValueChange).not.toHaveBeenCalled();

    await user.click(filter);
    await user.click(await screen.findByRole("option", { name: "전체" }));
    expect(onValueChange).not.toHaveBeenCalled();

    await user.click(filter);
    await user.click(await screen.findByRole("option", { name: "결제 완료" }));
    expect(onValueChange).toHaveBeenCalledWith("paid");
  });

  it("외부 옵션이 없으면 전체를 표시하고 필터를 비활성화한다", () => {
    render(
      <DataTableToolbar
        filterLabel="주문 상태"
        options={[]}
        value={null}
        onValueChange={vi.fn()}
      />,
    );

    const filter = screen.getByRole("combobox", { name: "주문 상태" });
    expect(filter).toHaveTextContent("전체");
    expect(filter).toBeDisabled();
  });
});
