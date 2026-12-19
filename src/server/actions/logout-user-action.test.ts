import "server-only";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/server/data/auth", () => ({
  logoutService: vi.fn().mockResolvedValue(undefined),
}));

import { logoutService } from "@/server/data/auth";
import { logoutUserAction } from "./logout-user-action";

describe("logoutUserAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("logoutService를 호출해 세션 쿠키를 삭제한다", async () => {
    await logoutUserAction();

    expect(logoutService).toHaveBeenCalledOnce();
  });
});
