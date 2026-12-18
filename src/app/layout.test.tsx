import { render, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Noto_Sans_KR: () => ({ variable: "sans" }),
  Gowun_Batang: () => ({ variable: "serif" }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
});

it("루트 레이아웃은 토스트 알림 영역을 하나만 렌더링한다", async () => {
  vi.stubEnv("BASE_URL", "http://localhost");
  vi.stubEnv("DEPLOYMENT_BASE_URL", "https://example.com");
  const { default: RootLayout } = await import("./layout");

  render(<RootLayout>페이지</RootLayout>, { container: document });

  expect(
    within(document.body).getByRole("region", { name: /^Notifications/ }),
  ).toBeInTheDocument();
});
