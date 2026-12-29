"use client";

import { toast } from "sonner";
import { useOrderStore } from "@/client/stores/useOrderStore";
import { logoutUserAction } from "@/server/actions/logout-user-action";
import { ROUTES } from "@/domain/route";

const useLogout = () => {
  const clearOrder = useOrderStore((state) => state.clearOrder);

  const logout = async () => {
    const result = await logoutUserAction();

    if (result.success === false) {
      toast.error(
        result.error.message || "로그아웃 처리 중 오류가 발생했습니다.",
      );
      return;
    }

    clearOrder();
    // 뒤로 가기 캐시에서 이 화면이 복원되면 메모리에 있던 데이터도 함께 돌아온다.
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) window.location.reload();
    });
    // 전체 새로고침으로 열어 메모리의 SWR 캐시와 라우터 캐시를 모두 버린다.
    window.location.assign(ROUTES.home);
  };

  return { logout };
};

export { useLogout };
