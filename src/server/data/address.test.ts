import "server-only";
import { afterEach, expect, it, vi } from "vitest";
import { resolveAddress } from "./address";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("일치하는 주소가 없으면 빈 검색 결과를 반환한다", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json({ documents: [] })),
  );
  expect(await resolveAddress("없는 주소")).toEqual({ documents: [] });
});
