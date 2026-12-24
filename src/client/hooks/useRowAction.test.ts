import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ApiResponse } from "@/domain/error";

import { useRowAction } from "./useRowAction";

const toastMocks = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast: toastMocks }));

const success: ApiResponse<{ message: string }> = {
  success: true,
  data: { message: "변경했습니다." },
};

const failure: ApiResponse<{ message: string }> = {
  success: false,
  error: { status: 403, message: "권한이 없습니다." },
};

describe("useRowAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("성공하면 메시지를 알리고 onSuccess와 onChanged를 실행한다", async () => {
    const onChanged = vi.fn();
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useRowAction(onChanged));

    act(() => result.current.runAction(async () => success, onSuccess));

    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(toastMocks.success).toHaveBeenCalledWith("변경했습니다.");
    expect(toastMocks.error).not.toHaveBeenCalled();
  });

  it("onChanged가 끝날 때까지 진행 중으로 알린다", async () => {
    let finishRefresh!: () => void;
    const refreshing = new Promise<void>((resolve) => {
      finishRefresh = resolve;
    });
    const onChanged = vi.fn(() => refreshing);
    const { result } = renderHook(() => useRowAction(onChanged));

    act(() => result.current.runAction(async () => success));
    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
    expect(result.current.isPending).toBe(true);

    await act(async () => finishRefresh());
    expect(result.current.isPending).toBe(false);
  });

  it("실패 응답이면 그 메시지를 알리고 onSuccess와 onChanged를 실행하지 않는다", async () => {
    const onChanged = vi.fn();
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useRowAction(onChanged));

    act(() => result.current.runAction(async () => failure, onSuccess));

    await waitFor(() =>
      expect(toastMocks.error).toHaveBeenCalledWith("권한이 없습니다."),
    );
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onChanged).not.toHaveBeenCalled();
  });

  it("작업이 예외로 끝나면 일반 오류를 알리고 onChanged를 실행하지 않는다", async () => {
    const onChanged = vi.fn();
    const { result } = renderHook(() => useRowAction(onChanged));

    act(() =>
      result.current.runAction(async () => {
        throw new Error("network");
      }),
    );

    await waitFor(() =>
      expect(toastMocks.error).toHaveBeenCalledWith(
        "작업을 완료하지 못했습니다. 다시 시도해주세요.",
      ),
    );
    expect(onChanged).not.toHaveBeenCalled();
  });
});
