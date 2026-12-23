import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { StoreProvider } from "./StoreProvider";
import { useAdminModalStore } from "./useAdminModalStore";
import { createAppStore } from "./create-app-store";

it("관리자 모달을 닫으면 선택한 열림 상태와 종류가 함께 초기화된다", () => {
  const store = createAppStore();
  store.setState({
    adminModalIsOpen: true,
    adminModalType: "EDIT-PREMIUMFEATURE",
  });
  const { result } = renderHook(
    () => ({
      isOpen: useAdminModalStore((s) => s.isOpen),
      type: useAdminModalStore((s) => s.type),
      close: useAdminModalStore((s) => s.closeModal),
    }),
    {
      wrapper: ({ children }) => (
        <StoreProvider store={store}>{children}</StoreProvider>
      ),
    },
  );
  expect(result.current.type).toBe("EDIT-PREMIUMFEATURE");
  act(() => result.current.close());
  expect(result.current).toMatchObject({ isOpen: false, type: null });
});
