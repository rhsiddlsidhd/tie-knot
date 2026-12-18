"use client";

import { useStore } from "zustand";
import type { OrderSlice } from "./slices/create-order-slice";
import { useAppStoreApi } from "./useAppStoreApi";

const useOrderStore = <T>(selector: (state: OrderSlice) => T): T => {
  return useStore(useAppStoreApi(), selector);
};

export { useOrderStore };
