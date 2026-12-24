import "server-only";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/server/data/auth", () => ({
  logout: vi.fn().mockResolvedValue(undefined),
}));

import { logout } from "@/server/data/auth";
import { logoutUserAction } from "./logout-user-action";

describe("logoutUserAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("logout를 호출해 세션 쿠키를 삭제한다", async () => {
    await logoutUserAction();

    expect(logout).toHaveBeenCalledOnce();
  });
});
