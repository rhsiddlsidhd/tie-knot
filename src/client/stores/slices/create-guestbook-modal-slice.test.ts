import { expect, it } from "vitest";
import { createAppStore } from "../create-app-store";

it("방명록 모달을 닫으면 내용이 유지되고 초기화하면 종류와 내용도 비워진다", () => {
  const store = createAppStore();
  const modal = store.getState();
  modal.setIsOpen({
    isOpen: true,
    type: "DELETE_GUESTBOOK",
    payload: "entry-1",
  });
  modal.closeGuestbookModal();
  expect(store.getState()).toMatchObject({
    guestbookModalIsOpen: false,
    guestbookModalType: "DELETE_GUESTBOOK",
    payload: "entry-1",
  });
  modal.clearIsOpen();
  expect(store.getState()).toMatchObject({
    guestbookModalType: null,
    payload: null,
  });
});
