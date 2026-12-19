import "server-only";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/server/data/product", () => ({
  incrementProductViewsService: vi.fn(),
}));

import { incrementProductViewsService } from "@/server/data/product";
import { incrementProductViewsAction } from "./increment-product-views-action";

describe("incrementProductViewsAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("서비스가 true를 리턴하면 success: true를 리턴한다", async () => {
    vi.mocked(incrementProductViewsService).mockResolvedValue(true);

    const result = await incrementProductViewsAction("product-1");

    expect(incrementProductViewsService).toHaveBeenCalledWith("product-1");
    expect(result).toEqual({ success: true, data: { success: true } });
  });

  it("서비스가 false를 리턴하면 data.success: false를 리턴한다", async () => {
    vi.mocked(incrementProductViewsService).mockResolvedValue(false);

    const result = await incrementProductViewsAction("not-a-valid-id");

    expect(result).toEqual({ success: true, data: { success: false } });
  });
});
