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
          kind: "action",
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
    await userEvent.click(
      await within(dialog).findByRole("button", { name: "삭제" }),
    );

    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
    expect(action).toHaveBeenCalledExactlyOnceWith("review-1");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("실패 응답이면 오류 메시지를 알리고 갱신하지 않으며 대화상자를 열어둔다", async () => {
    const action = vi.fn().mockResolvedValue(failure);
    const { onChanged } = renderActions({ action, confirm: true });

    await userEvent.click(screen.getByRole("button", { name: "삭제" }));
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(
      await within(dialog).findByRole("button", { name: "삭제" }),
    );

    await waitFor(() =>
      expect(toastMocks.error).toHaveBeenCalledWith("권한이 없습니다."),
    );
    expect(onChanged).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog")).toBeVisible();
  });

  it("명령이 예외를 던지면 일반 오류 메시지를 알리고 갱신하지 않으며 확인창이 유지된다", async () => {
    const action = vi.fn().mockRejectedValue(new Error("network"));
    const { onChanged } = renderActions({ action, confirm: true });

    await userEvent.click(screen.getByRole("button", { name: "삭제" }));
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(
      await within(dialog).findByRole("button", { name: "삭제" }),
    );

    await waitFor(() =>
      expect(toastMocks.error).toHaveBeenCalledWith(
        "작업을 완료하지 못했습니다. 다시 시도해주세요.",
      ),
    );
    // 알림은 전환 안에서 먼저 뜨므로, 전환이 끝나 확인 버튼이 돌아올 때까지 기다린다.
    expect(
      await within(screen.getByRole("alertdialog")).findByRole("button", {
        name: "삭제",
      }),
    ).toBeEnabled();
    expect(onChanged).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog")).toBeVisible();
  });

  it("typedField를 지정하면 그 행 필드 값을 그대로 입력해야 확인 버튼이 활성화된다", async () => {
    const action = vi.fn().mockResolvedValue(success);
    const user = userEvent.setup();
    render(
      <DataTableActions<Row>
        id={row.id}
        item={row}
        onChanged={vi.fn()}
        commands={[
          {
            kind: "action",
            key: "purge",
            label: "영구 삭제",
            confirm: {
              title: "영구 삭제",
              description: "복구할 수 없습니다.",
              typedField: { key: "title", label: "상품명" },
            },
            action,
          },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: "영구 삭제" }));
    const dialog = within(await screen.findByRole("alertdialog"));
    const confirmButton = dialog.getByRole("button", { name: "영구 삭제" });
    const input = dialog.getByRole("textbox", {
      name: '확인을 위해 상품명 "청첩장"을(를) 입력하세요',
    });
    expect(confirmButton).toBeDisabled();

    await user.type(input, "청첩");
    expect(confirmButton).toBeDisabled();

    await user.type(input, "장");
    expect(confirmButton).toBeEnabled();

    await user.click(confirmButton);
    await waitFor(() =>
      expect(action).toHaveBeenCalledExactlyOnceWith("review-1"),
    );
  });

  it("link 명령은 href의 {id}를 인코딩한 행 식별자로 바꾼 링크로 표시한다", () => {
    render(
      <DataTableActions<Row>
        id="a b/1"
        item={row}
        onChanged={vi.fn()}
        commands={[
          {
            kind: "link",
            key: "edit",
            label: "수정",
            href: "/admin/products/{id}/edit",
          },
        ]}
      />,
    );

    expect(screen.getByRole("link", { name: "수정" })).toHaveAttribute(
      "href",
      "/admin/products/a%20b%2F1/edit",
    );
  });

  it("open 명령은 누르면 행 데이터를 onOpen에 넘기고 갱신을 알리지 않는다", async () => {
    const onOpen = vi.fn();
    const onChanged = vi.fn();
    render(
      <DataTableActions<Row>
        id={row.id}
        item={row}
        onChanged={onChanged}
        commands={[{ kind: "open", key: "edit", label: "수정", onOpen }]}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "수정" }));

    expect(onOpen).toHaveBeenCalledExactlyOnceWith(row);
    expect(onChanged).not.toHaveBeenCalled();
    expect(toastMocks.error).not.toHaveBeenCalled();
  });
});
