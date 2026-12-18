import "client-only";

import { useContext } from "react";
import type { Context } from "react";

const useContextState = <State>(context: Context<State | null>): State => {
  const value = useContext(context);
  if (!value) throw new Error("Provider is missing!");
  return value;
};

export { useContextState };
