import { createContext } from "react";
import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useContextState } from "./useContextState";

it("Provider 밖에서 컨텍스트를 조회하면 오류를 알린다", () => {
  const context = createContext<number | null>(null);
  expect(() => renderHook(() => useContextState(context))).toThrow(
    "Provider is missing!",
  );
});
