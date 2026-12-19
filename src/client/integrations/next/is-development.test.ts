import { afterEach, expect, it, vi } from "vitest";
import { isDevelopment } from "./is-development";

afterEach(() => {
  vi.unstubAllEnvs();
});

it("개발 모드에서만 오류 상세를 표시할 수 있다", () => {
  vi.stubEnv("NODE_ENV", "development");
  expect(isDevelopment()).toBe(true);
  vi.stubEnv("NODE_ENV", "production");
  expect(isDevelopment()).toBe(false);
  vi.stubEnv("NODE_ENV", "test");
  expect(isDevelopment()).toBe(false);
});
