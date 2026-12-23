import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ApiResponse } from "@/domain/error";
import { DataTableActions } from "@/ui/components/molecules/DataTableActions";

const toastMocks = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast: toastMocks }));

interface Row {
  id: string;
  title: string;
  content: string;
}

const row: Row = { id: "review-1", title: "청첩장", content: "좋아요" };

const success: ApiResponse<{ message: string }> = {
  success: true,
  data: { message: "삭제했습니다." },
};

const failure: ApiResponse<{ message: string }> = {
  success: false,
  error: { category: "FORBIDDEN", message: "권한이 없습니다." },
};

const renderActions = ({
  action,
  confirm,
}: {
  action: (id: string) => Promise<ApiResponse<{ message: string }>>;
  confirm?: boolean;
}) => {
  const onChanged = vi.fn();
  render(
    <DataTableActions<Row>
      id={row.id}
      item={row}
      onChanged={onChanged}
      commands={[
        {
          key: "delete",
          label: "삭제",
          action,
          ...(confirm
            ? {
                confirm: {
                  title: "리뷰 삭제",
                  description: "삭제한 리뷰는 복구할 수 없습니다.",
                  fields: [
                    { key: "title", label: "상품명" },
                    { key: "content", label: "리뷰 전문" },
                  ],
                },
              }
            : {}),
        },
      ]}
    />,
  );
  return { onChanged };
};

describe("DataTableActions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("확인 없는 명령은 누르면 행 id로 바로 실행하고 성공 메시지와 갱신을 알린다", async () => {
    const action = vi.fn().mockResolvedValue(success);
    const { onChanged } = renderActions({ action });

    await userEvent.click(screen.getByRole("button", { name: "삭제" }));

    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
    expect(action).toHaveBeenCalledExactlyOnceWith("review-1");
    expect(toastMocks.success).toHaveBeenCalledWith("삭제했습니다.");
  });

  it("확인이 필요한 명령은 대화상자를 열고 지정한 행 필드를 보여준 뒤 실행하지 않는다", async () => {
    const action = vi.fn().mockResolvedValue(success);
    renderActions({ action, confirm: true });

    await userEvent.click(screen.getByRole("button", { name: "삭제" }));

    expect(await screen.findByText("리뷰 삭제")).toBeVisible();
    expect(screen.getByText("삭제한 리뷰는 복구할 수 없습니다.")).toBeVisible();
    expect(screen.getByText("상품명")).toBeVisible();
    expect(screen.getByText("청첩장")).toBeVisible();
    expect(screen.getByText("좋아요")).toBeVisible();
    expect(action).not.toHaveBeenCalled();
  });

  it("대화상자에서 확인하면 실행하고 대화상자를 닫는다", async () => {
    const action = vi.fn().mockResolvedValue(success);
    const { onChanged } = renderActions({ action, confirm: true });

    await userEvent.click(screen.getByRole("button", { name: "삭제" }));
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "삭제" }));

    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
    expect(action).toHaveBeenCalledExactlyOnceWith("review-1");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("실패 응답이면 오류 메시지를 알리고 갱신하지 않으며 대화상자를 열어둔다", async () => {
    const action = vi.fn().mockResolvedValue(failure);
    const { onChanged } = renderActions({ action, confirm: true });

    await userEvent.click(screen.getByRole("button", { name: "삭제" }));
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "삭제" }));

    await waitFor(() =>
      expect(toastMocks.error).toHaveBeenCalledWith("권한이 없습니다."),
    );
    expect(onChanged).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog")).toBeVisible();
  });

  it("명령이 예외를 던지면 일반 오류 메시지를 알리고 갱신하지 않는다", async () => {
    const action = vi.fn().mockRejectedValue(new Error("network"));
    const { onChanged } = renderActions({ action });

    await userEvent.click(screen.getByRole("button", { name: "삭제" }));

    await waitFor(() =>
      expect(toastMocks.error).toHaveBeenCalledWith(
        "작업을 완료하지 못했습니다. 다시 시도해주세요.",
      ),
    );
    expect(onChanged).not.toHaveBeenCalled();
  });
});
