"use client";

import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import type { GuestbookModalSlice } from "./slices/create-guestbook-modal-slice";
import { useAppStoreApi } from "./useAppStoreApi";

interface GuestbookModalView {
  isOpen: GuestbookModalSlice["guestbookModalIsOpen"];
  type: GuestbookModalSlice["guestbookModalType"];
  payload: GuestbookModalSlice["payload"];
  setIsOpen: GuestbookModalSlice["setIsOpen"];
  closeModal: GuestbookModalSlice["closeGuestbookModal"];
  clearIsOpen: GuestbookModalSlice["clearIsOpen"];
}

const identityGuestbookModalView = (state: GuestbookModalView) => state;

const useGuestbookModalStore = <T = GuestbookModalView>(
  selector: (state: GuestbookModalView) => T = identityGuestbookModalView as (
    state: GuestbookModalView,
  ) => T,
): T => {
  const store = useAppStoreApi();
  return useStore(
    store,
    useShallow((s) =>
      selector({
        isOpen: s.guestbookModalIsOpen,
        type: s.guestbookModalType,
        payload: s.payload,
        setIsOpen: s.setIsOpen,
        closeModal: s.closeGuestbookModal,
        clearIsOpen: s.clearIsOpen,
      }),
    ),
  );
};

export { useGuestbookModalStore };
