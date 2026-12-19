"use client";

import { useStore } from "zustand";
import type { AdminModalSlice } from "./slices/create-admin-modal-slice";
import { useAppStoreApi } from "./useAppStoreApi";

interface AdminModalView {
  isOpen: AdminModalSlice["adminModalIsOpen"];
  type: AdminModalSlice["adminModalType"];
  props: AdminModalSlice["props"];
  openModal: AdminModalSlice["openModal"];
  closeModal: AdminModalSlice["closeAdminModal"];
}

const useAdminModalStore = <T>(selector: (state: AdminModalView) => T): T => {
  const store = useAppStoreApi();
  return useStore(store, (s) =>
    selector({
      isOpen: s.adminModalIsOpen,
      type: s.adminModalType,
      props: s.props,
      openModal: s.openModal,
      closeModal: s.closeAdminModal,
    }),
  );
};

export { useAdminModalStore };
