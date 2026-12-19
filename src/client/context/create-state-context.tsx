"use client";

import type { ReactNode } from "react";
import { createContext } from "react";

const createStateContext = <State, InitialValue>(
  useValue: (initialValue: InitialValue) => State,
) => {
  const StateContext = createContext<State | null>(null);

  const StateProvider = ({
    initialValue,
    children,
  }: {
    initialValue: InitialValue;
    children: ReactNode;
  }) => (
    <StateContext.Provider value={useValue(initialValue)}>
      {children}
    </StateContext.Provider>
  );

  return [StateProvider, StateContext] as const;
};

export { createStateContext };
