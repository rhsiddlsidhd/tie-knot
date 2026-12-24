"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import type { ApiResponse } from "@/domain/error";

const UNEXPECTED_ERROR_MESSAGE =
  "작업을 완료하지 못했습니다. 다시 시도해주세요.";

// 표의 행에서 Action을 실행하고 결과를 알린다.
// onChanged가 끝날 때까지 isPending을 유지해 바뀌기 전 행을 다시 누르지 못하게 한다.
const useRowAction = (onChanged: () => unknown) => {
  const [isPending, startTransition] = useTransition();

  const runAction = (
    action: () => Promise<ApiResponse<{ message: string }>>,
    onSuccess?: () => void,
  ) => {
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.success) {
          toast.error(result.error.message);
          return;
        }
        onSuccess?.();
        toast.success(result.data.message);
        await onChanged();
      } catch {
        toast.error(UNEXPECTED_ERROR_MESSAGE);
      }
    });
  };

  return { isPending, runAction };
};

export { useRowAction };
