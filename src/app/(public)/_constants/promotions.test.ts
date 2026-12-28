import { describe, it, expect } from "vitest";
import { PROMOTIONS } from "./promotions";

describe("PROMOTIONS", () => {
  it.each([
    ["brand-intro", "/products/invitation"],
    [
      "launch-discount",
      "/products/invitation?subCategory=mobile-wedding-invitation",
    ],
    ["trust-review", "/products/ceremony/6b2e0d5dfa47abc43a589d5c"],
  ])("%s 배너의 버튼은 %s로 이동한다", (id, href) => {
    const promotion = PROMOTIONS.find((item) => item.id === id);

    expect(promotion?.content.cta.href).toBe(href);
  });
});
