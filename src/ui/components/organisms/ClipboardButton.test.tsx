import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClipboardButton } from "@/ui/components/organisms/ClipboardButton";

describe("ClipboardButton", () => {
  it("isCopied 여부와 무관하게 'Copy to clipboard' 접근성 라벨을 유지한다", () => {
    const { rerender } = render(
      <ClipboardButton isCopied={false} onCopy={vi.fn()} />,
    );
    expect(
      screen.getByRole("button", { name: "Copy to clipboard" }),
    ).toBeInTheDocument();

    rerender(<ClipboardButton isCopied={true} onCopy={vi.fn()} />);
    expect(
      screen.getByRole("button", { name: "Copy to clipboard" }),
    ).toBeInTheDocument();
  });

  it("복사된 동안에만 복사 완료를 상태 메시지로 알린다", () => {
    const { rerender } = render(
      <ClipboardButton isCopied={false} onCopy={vi.fn()} />,
    );
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    rerender(<ClipboardButton isCopied={true} onCopy={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent("복사되었습니다");
  });

  it("클릭하면 onCopy를 호출한다", async () => {
    const onCopy = vi.fn();
    const user = userEvent.setup();
    render(<ClipboardButton isCopied={false} onCopy={onCopy} />);

    await user.click(screen.getByRole("button", { name: "Copy to clipboard" }));

    expect(onCopy).toHaveBeenCalledTimes(1);
  });
});
