import "server-only";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/server/data/auth", () => ({
  logoutService: vi.fn().mockResolvedValue(undefined),
}));

import { logoutService } from "@/server/data/auth";
import { logoutUser } from "./logout-user";

describe("logoutUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("logoutService를 호출해 세션 쿠키를 삭제한다", async () => {
    await logoutUser();

    expect(logoutService).toHaveBeenCalledOnce();
  });
});
