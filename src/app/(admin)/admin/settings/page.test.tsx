import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

const { verifySessionMock } = vi.hoisted(() => ({
  verifySessionMock: vi.fn(),
}));

vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("./_components/SettingsTabs", () => ({
  SettingsTabs: () => <div>설정 탭</div>,
}));

import SettingsPage from "./page";

describe("관리자 설정 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifySessionMock.mockResolvedValue({ role: "ADMIN" });
  });

  it("ADMIN 권한을 확인하고 공용 머리말과 설정 탭을 보여준다", async () => {
    const { container } = render(await SettingsPage());

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
    const header = container.querySelector<HTMLElement>(
      "[data-slot='admin-page-header']",
    );
    if (!header) throw new Error("머리말을 찾지 못했습니다");
    expect(
      within(header).getByRole("heading", { level: 1, name: "설정" }),
    ).toBeVisible();
    expect(
      within(header).getByText(
        "mock UI만 구현 — 실제 사이트 설정 저장 기능은 아직 없습니다.",
      ),
    ).toBeVisible();
    expect(screen.getByText("설정 탭")).toBeVisible();
  });

  it("인증에 실패하면(verifySession이 throw) 렌더링하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(SettingsPage()).rejects.toThrow("redirect");
  });
});
