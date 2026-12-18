"use client";

import { useReducer } from "react";
import { createStateContext } from "../create-state-context";
import { filterReducer } from "./reducer";
import type { ProductFilterState } from "./type";

const [ProductFilterProvider, ProductFilterContext] = createStateContext(
  (init: ProductFilterState) => useReducer(filterReducer, init),
);

export { ProductFilterProvider, ProductFilterContext };
