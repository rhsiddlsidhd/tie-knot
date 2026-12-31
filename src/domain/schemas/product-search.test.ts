import { describe, it, expect } from "vitest";
import { searchTermSchema } from "./product-search";

describe("searchTermSchema", () => {
  it("앞뒤 공백을 지운다", () => {
    expect(searchTermSchema.parse("  청첩장  ")).toBe("청첩장");
  });

  it("100자는 받고 101자는 거절한다", () => {
    expect(searchTermSchema.safeParse("가".repeat(100)).success).toBe(true);
    expect(searchTermSchema.safeParse("가".repeat(101)).success).toBe(false);
  });
});
