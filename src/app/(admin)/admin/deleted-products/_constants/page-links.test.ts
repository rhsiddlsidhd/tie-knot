import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { DELETED_PRODUCT_PAGE_LINKS } from "./page-links";

describe("휴지통 머리말", () => {
  it.each([{ label: "상품 목록", href: "/admin/products" }])(
    "$label 링크는 실제로 있는 $href 화면으로 이동한다",
    ({ label, href }) => {
      expect(
        DELETED_PRODUCT_PAGE_LINKS.find((link) => link.label === label)?.href,
      ).toBe(href);
      expect(existsSync(`src/app/(admin)${href}/page.tsx`)).toBe(true);
    },
  );
});
