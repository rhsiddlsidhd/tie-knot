import "client-only";

import type { StateCreator } from "zustand";
import type { PremiumFeature } from "@/domain/premium-feature";
import type { Product } from "@/domain/product";
import type { AppStore } from "../create-app-store";

interface AdminModalPropsMap {
  "EDIT-PRODUCT": { product: Product; onRefreshed: () => void };
  "EDIT-PREMIUMFEATURE": {
    premiumFeature: PremiumFeature;
    onRefreshed: () => void;
  };
}

type AdminModalType = keyof AdminModalPropsMap;

// isOpen/type/closeModal은 방명록 모달 슬라이스와 결합 시 충돌해 접두사를 붙였다.
// props는 다른 슬라이스와 겹치지 않아 그대로 둔다.
interface AdminModalSlice {
  adminModalIsOpen: boolean;
  adminModalType: null | AdminModalType;
  props: AdminModalPropsMap[AdminModalType] | Record<string, never>;
  openModal: <T extends AdminModalType>(
    type: T,
    props: AdminModalPropsMap[T],
  ) => void;
  closeAdminModal: () => void;
}

const initialAdminModalState: Pick<
  AdminModalSlice,
  "adminModalIsOpen" | "adminModalType" | "props"
> = {
  adminModalIsOpen: false,
  adminModalType: null,
  props: {},
};

const createAdminModalSlice: StateCreator<AppStore, [], [], AdminModalSlice> = (
  set,
) => ({
  ...initialAdminModalState,
  openModal: (type, props) =>
    set({ adminModalIsOpen: true, adminModalType: type, props }),
  closeAdminModal: () =>
    set({ ...initialAdminModalState, adminModalIsOpen: false }),
});

export {
  createAdminModalSlice,
  type AdminModalPropsMap,
  type AdminModalType,
  type AdminModalSlice,
};
