import { afterEach, expect, it, vi } from "vitest";
import { GET } from "./route";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("은행 목록을 조회하면 응답의 data에 은행 코드와 한국어 이름을 담는다", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      Response.json({
        items: [{ bank: "TEST", name: { ko: "테스트은행" } }],
      }),
    ),
  );
  const response = await GET();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    success: true,
    data: [{ bank: "TEST", name: { ko: "테스트은행" } }],
  });
});
