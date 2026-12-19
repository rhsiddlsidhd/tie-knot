import { describe, it, expect } from "vitest";
import {
  premiumFeatureSchema,
  premiumFeatureResponseSchema,
} from "./premium-feature";

const validInput = {
  code: "GALLERY_LIGHTBOX",
  label: "갤러리 확대 보기",
  description: "사진을 눌러 전체화면으로 크게 볼 수 있습니다.",
  additionalPrice: 3000,
  isActive: true,
};

describe("premiumFeatureSchema", () => {
  it("청첩장이 구현한 기능 code면 통과한다", () => {
    const result = premiumFeatureSchema.safeParse(validInput);

    expect(result.success).toBe(true);
  });

  it("구현되지 않은 code는 거부한다", () => {
    const result = premiumFeatureSchema.safeParse({
      ...validInput,
      code: "MAP",
    });

    expect(result.success).toBe(false);
  });

  it("대소문자가 다른 code는 거부한다", () => {
    const result = premiumFeatureSchema.safeParse({
      ...validInput,
      code: "gallery_lightbox",
    });

    expect(result.success).toBe(false);
  });

  it("code가 비어 있으면 거부한다", () => {
    const result = premiumFeatureSchema.safeParse({ ...validInput, code: "" });

    expect(result.success).toBe(false);
  });

  it("code 거부 사유를 code 필드 오류로 알린다", () => {
    const result = premiumFeatureSchema.safeParse({
      ...validInput,
      code: "MAP",
    });

    expect(result.success).toBe(false);
    if (result.success) return;
    const [issue] = result.error.issues;
    expect(issue).toMatchObject({ path: ["code"] });
  });

  it("설명이 20자 미만이면 거부한다", () => {
    const result = premiumFeatureSchema.safeParse({
      ...validInput,
      description: "짧은 설명",
    });

    expect(result.success).toBe(false);
  });
  it("isActive가 false여도 통과한다", () => {
    const result = premiumFeatureSchema.safeParse({
      ...validInput,
      isActive: false,
    });

    expect(result.success).toBe(true);
  });

  it("isActive가 없으면 거부한다", () => {
    const withoutIsActive = { ...validInput } as Partial<typeof validInput>;
    delete withoutIsActive.isActive;

    const result = premiumFeatureSchema.safeParse(withoutIsActive);

    expect(result.success).toBe(false);
  });
});

it("프리미엄 기능 응답에서 잘못된 생성일을 거부한다", () => {
  const feature = {
    _id: "f1",
    code: "feature",
    label: "기능",
    description: "설명",
    additionalPrice: 1000,
    isActive: true,
    createdAt: "2026-01-01T00:00:00Z",
  };
  expect(premiumFeatureResponseSchema.safeParse(feature).success).toBe(true);
  expect(
    premiumFeatureResponseSchema.safeParse({ ...feature, createdAt: "invalid" })
      .success,
  ).toBe(false);
});
