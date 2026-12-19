"use client";

import type { ReactNode } from "react";
import { useReducer } from "react";
import { createStateContext } from "../create-state-context";
import { guestbookDemoReducer, initialGuestbookDemoState } from "./reducer";
import type { GuestbookDemoState } from "./type";

const [StateProvider, GuestbookDemoContext] = createStateContext(
  (init: GuestbookDemoState) => useReducer(guestbookDemoReducer, init),
);

const GuestbookDemoProvider = ({
  children,
  initialValue = initialGuestbookDemoState,
}: {
  children: ReactNode;
  initialValue?: GuestbookDemoState;
}) => <StateProvider initialValue={initialValue}>{children}</StateProvider>;

export { GuestbookDemoProvider, GuestbookDemoContext };
