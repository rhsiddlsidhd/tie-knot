import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useAppStoreApi } from "./useAppStoreApi";

it("스토어 Provider가 없으면 오류를 알린다", () => {
  expect(() => renderHook(() => useAppStoreApi())).toThrow(
    "StoreProvider is missing!",
  );
});
