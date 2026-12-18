import "server-only";
import { afterEach, expect, it, vi } from "vitest";
import {
  getMetadataBaseUrl,
  getCronSecret,
  getPortOneWebhookSecret,
} from "./environment";

afterEach(() => {
  vi.unstubAllEnvs();
});

it("개발 환경에서만 로컬 메타데이터 주소를 사용한다", () => {
  vi.stubEnv("BASE_URL", "http://localhost:3000");
  vi.stubEnv("DEPLOYMENT_BASE_URL", "https://example.com");
  vi.stubEnv("NODE_ENV", "development");
  expect(getMetadataBaseUrl()).toBe("http://localhost:3000");
  vi.stubEnv("NODE_ENV", "production");
  expect(getMetadataBaseUrl()).toBe("https://example.com");
});

it.each(["BASE_URL", "DEPLOYMENT_BASE_URL"])(
  "%s가 빠지면 메타데이터 설정에 실패한다",
  (key) => {
    vi.stubEnv("BASE_URL", "http://localhost:3000");
    vi.stubEnv("DEPLOYMENT_BASE_URL", "https://example.com");
    vi.stubEnv(key, "");
    expect(getMetadataBaseUrl).toThrow("환경변수가 설정되지 않았습니다.");
  },
);

it("요청 시점에 크론과 웹훅의 시크릿을 구분해 읽는다", () => {
  vi.stubEnv("CRON_SECRET", "cron");
  vi.stubEnv("PORTONE_WEBHOOK_SECRET", "webhook");
  expect(getCronSecret()).toBe("cron");
  expect(getPortOneWebhookSecret()).toBe("webhook");
});
