import "server-only";
import { expect, it } from "vitest";
import { FeatureModel } from "./feature";

it("추가 요금과 활성 여부를 생략하면 무료 활성 기능이 된다", () => {
  const feature = new FeatureModel({ code: "gallery", label: "갤러리" });
  expect(feature.additionalPrice).toBe(0);
  expect(feature.isActive).toBe(true);
});
