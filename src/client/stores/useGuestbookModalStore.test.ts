import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { StoreProvider } from "./StoreProvider";
import { useGuestbookModalStore } from "./useGuestbookModalStore";

it("연락처 모달을 열면 기본 반환값과 선택한 값에 같은 내용이 반영된다", () => {
  const { result } = renderHook(
    () => ({
      modal: useGuestbookModalStore(),
      payload: useGuestbookModalStore((s) => s.payload),
    }),
    { wrapper: StoreProvider },
  );
  act(() =>
    result.current.modal.setIsOpen({
      isOpen: true,
      type: "VIEW_CONTACT",
      payload: "신부",
    }),
  );
  expect(result.current.modal).toMatchObject({
    isOpen: true,
    type: "VIEW_CONTACT",
    payload: "신부",
  });
  expect(result.current.payload).toBe("신부");
});
