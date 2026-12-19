import { afterEach, expect, it, vi } from "vitest";
import { getPortOneStoreId, getPortOneChannelKey } from "./public-config";

afterEach(() => {
  vi.unstubAllEnvs();
});

it("결제 시점의 상점 ID와 채널 키를 구분해 읽는다", () => {
  vi.stubEnv("NEXT_PUBLIC_PORTONE_STORE_ID", "store");
  vi.stubEnv("NEXT_PUBLIC_PORTONE_CHANNEL_KEY", "channel");
  expect(getPortOneStoreId()).toBe("store");
  expect(getPortOneChannelKey()).toBe("channel");
});
