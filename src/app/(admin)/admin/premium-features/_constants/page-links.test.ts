import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  PREMIUM_FEATURE_FORM_PAGE_LINKS,
  PREMIUM_FEATURE_PAGE_LINKS,
} from "./page-links";

describe("프리미엄 기능 목록 머리말", () => {
  it.each([{ label: "기능 등록", href: "/admin/premium-features/new" }])(
    "$label 링크는 실제로 있는 $href 화면으로 이동한다",
    ({ label, href }) => {
      expect(
        PREMIUM_FEATURE_PAGE_LINKS.find((link) => link.label === label)?.href,
      ).toBe(href);
      expect(existsSync(`src/app/(admin)${href}/page.tsx`)).toBe(true);
    },
  );
});

describe("프리미엄 기능 등록·수정 머리말", () => {
  it.each([{ label: "기능 목록", href: "/admin/premium-features" }])(
    "$label 링크는 실제로 있는 $href 화면으로 이동한다",
    ({ label, href }) => {
      expect(
        PREMIUM_FEATURE_FORM_PAGE_LINKS.find((link) => link.label === label)
          ?.href,
      ).toBe(href);
      expect(existsSync(`src/app/(admin)${href}/page.tsx`)).toBe(true);
    },
  );
});
