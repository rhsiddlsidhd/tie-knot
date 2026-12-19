import "server-only";
import { afterEach, expect, it, vi } from "vitest";
import {
  getAppUrl,
  getCronSecret,
  getPortOneWebhookSecret,
} from "./environment";

afterEach(() => {
  vi.unstubAllEnvs();
});

it.each(["http://localhost:3000", "https://example.com"])(
  "APP_URL이 %s이면 해당 주소를 사용한다",
  (value) => {
    vi.stubEnv("APP_URL", value);
    expect(getAppUrl().origin).toBe(value);
  },
);

it("APP_URL이 빠지면 설정에 실패한다", () => {
  vi.stubEnv("APP_URL", "");
  expect(getAppUrl).toThrow("APP_URL 환경변수가 설정되지 않았습니다.");
});

it.each(["invalid", "ftp://example.com"])(
  "APP_URL이 %s이면 설정에 실패한다",
  (value) => {
    vi.stubEnv("APP_URL", value);
    expect(getAppUrl).toThrow("APP_URL은 유효한 HTTP(S) URL이어야 합니다.");
  },
);

it("요청 시점에 크론과 웹훅의 시크릿을 구분해 읽는다", () => {
  vi.stubEnv("CRON_SECRET", "cron");
  vi.stubEnv("PORTONE_WEBHOOK_SECRET", "webhook");
  expect(getCronSecret()).toBe("cron");
  expect(getPortOneWebhookSecret()).toBe("webhook");
});
