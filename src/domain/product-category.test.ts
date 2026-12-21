import { describe, it, expect } from "vitest";
import {
  categoryRequiresShipping,
  listCategoryDefinitions,
  isProductCategory,
  isSubCategory,
  getCategoryOptions,
  getSubCategoryOptions,
  findProductCategoriesByTerm,
  findSubCategoriesByTerm,
  getAvailableSubCategories,
  PRODUCT_CATEGORIES,
  MOBILE_INVITATION_CATEGORY,
} from "./product-category";

describe("categoryRequiresShipping", () => {
  it("모바일초대장은 디지털 상품이라 배송이 필요 없다", () => {
    expect(categoryRequiresShipping(MOBILE_INVITATION_CATEGORY)).toBe(false);
  });

  it("모바일초대장을 제외한 모든 카테고리는 배송이 필요하다", () => {
    const shippingCategories = PRODUCT_CATEGORIES.filter(
      (category) => category !== MOBILE_INVITATION_CATEGORY,
    );

    for (const category of shippingCategories) {
      expect(categoryRequiresShipping(category)).toBe(true);
    }
  });

  it("카테고리가 정해지지 않았으면 배송이 필요하다고 본다(안전한 기본값)", () => {
    expect(categoryRequiresShipping(undefined)).toBe(true);
  });
});

describe("isProductCategory", () => {
  it("invitation은 유효한 카테고리다", () => {
    expect(isProductCategory(MOBILE_INVITATION_CATEGORY)).toBe(true);
  });

  it("신규 4개 카테고리(favor/accessory/guestbook/ceremony)도 유효하다 (REQ-1)", () => {
    expect(isProductCategory("favor")).toBe(true);
    expect(isProductCategory("accessory")).toBe(true);
    expect(isProductCategory("guestbook")).toBe(true);
    expect(isProductCategory("ceremony")).toBe(true);
  });

  it("business-card는 더 이상 유효한 카테고리가 아니다 (레거시 제거)", () => {
    expect(isProductCategory("business-card")).toBe(false);
  });

  it("알 수 없는 값은 유효하지 않다", () => {
    expect(isProductCategory("unknown")).toBe(false);
  });
});

describe("isSubCategory", () => {
  it("invitation의 서브 카테고리는 유효하다", () => {
    expect(isSubCategory("wedding")).toBe(true);
    expect(isSubCategory("first-birthday")).toBe(true);
  });

  it("신규 14개 서브카테고리가 전부 유효하다 (REQ-1, 라벨맵 누락 시 여기서 false로 조용히 깨짐)", () => {
    const newSubCategories = [
      "candle",
      "diffuser",
      "soap",
      "magnet",
      "handkerchief",
      "ring-pillow",
      "welcome-board",
      "polaroid-frame",
      "book",
      "stamp",
      "candle-holder",
      "escort-card",
      "program-book",
      "aisle-runner",
    ];

    newSubCategories.forEach((value) => {
      expect(isSubCategory(value)).toBe(true);
    });
  });

  it("business-card 전용이었던 서브 카테고리(store/creator)는 더 이상 유효하지 않다", () => {
    expect(isSubCategory("store")).toBe(false);
    expect(isSubCategory("creator")).toBe(false);
  });
});

describe("getCategoryOptions, listCategoryDefinitions", () => {
  it("대분류의 고정 키와 기존 슬러그·표시 이름을 유지한다", () => {
    expect(
      listCategoryDefinitions().filter(({ parentKey }) => parentKey === null),
    ).toEqual([
      {
        key: "category:mobile-invitation",
        slug: "mobile-invitation",
        label: "모바일초대장",
        parentKey: null,
      },
      {
        key: "category:event-favor",
        slug: "favor",
        label: "답례품",
        parentKey: null,
      },
      {
        key: "category:wedding-accessory",
        slug: "accessory",
        label: "웨딩소품",
        parentKey: null,
      },
      {
        key: "category:guestbook",
        slug: "guestbook",
        label: "방명록 굿즈",
        parentKey: null,
      },
      {
        key: "category:ceremony-supply",
        slug: "ceremony",
        label: "예식 용품",
        parentKey: null,
      },
    ]);
  });

  it("소분류 21개의 고정 키와 기존 소속·슬러그·표시 이름을 유지한다", () => {
    const children = listCategoryDefinitions().filter(
      ({ parentKey }) => parentKey !== null,
    );
    expect(
      children.map(({ key, slug, label, parentKey }) => [
        key,
        slug,
        label,
        parentKey,
      ]),
    ).toEqual([
      [
        "subcategory:wedding",
        "wedding",
        "청첩장",
        "category:mobile-invitation",
      ],
      [
        "subcategory:first-birthday",
        "first-birthday",
        "돌잔치",
        "category:mobile-invitation",
      ],
      ["subcategory:candle", "candle", "캔들", "category:event-favor"],
      ["subcategory:diffuser", "diffuser", "디퓨저", "category:event-favor"],
      ["subcategory:soap", "soap", "비누", "category:event-favor"],
      ["subcategory:magnet", "magnet", "마그넷", "category:event-favor"],
      [
        "subcategory:handkerchief",
        "handkerchief",
        "손수건",
        "category:event-favor",
      ],
      [
        "subcategory:cookie",
        "cookie",
        "수제 쿠키 세트",
        "category:event-favor",
      ],
      [
        "subcategory:ring-pillow",
        "ring-pillow",
        "링필로우",
        "category:wedding-accessory",
      ],
      [
        "subcategory:welcome-board",
        "welcome-board",
        "웰컴보드",
        "category:wedding-accessory",
      ],
      [
        "subcategory:polaroid-frame",
        "polaroid-frame",
        "폴라로이드 액자",
        "category:wedding-accessory",
      ],
      [
        "subcategory:hairpin",
        "hairpin",
        "진주 헤어핀 세트",
        "category:wedding-accessory",
      ],
      ["subcategory:book", "book", "방명록", "category:guestbook"],
      ["subcategory:stamp", "stamp", "스탬프", "category:guestbook"],
      [
        "subcategory:candle-holder",
        "candle-holder",
        "캔들홀더",
        "category:ceremony-supply",
      ],
      [
        "subcategory:escort-card",
        "escort-card",
        "에스코트 카드",
        "category:ceremony-supply",
      ],
      [
        "subcategory:program-book",
        "program-book",
        "예식 순서지",
        "category:ceremony-supply",
      ],
      [
        "subcategory:aisle-runner",
        "aisle-runner",
        "아일 러너",
        "category:ceremony-supply",
      ],
      [
        "subcategory:flower-basket",
        "flower-basket",
        "화동 바구니",
        "category:ceremony-supply",
      ],
      [
        "subcategory:envelope-set",
        "envelope-set",
        "축의금 봉투 세트",
        "category:ceremony-supply",
      ],
      [
        "subcategory:vow-book",
        "vow-book",
        "예식 문서 케이스 세트",
        "category:ceremony-supply",
      ],
    ]);
  });

  it("모든 키가 유일하고 소분류의 부모 키는 대분류를 가리킨다", () => {
    const definitions = listCategoryDefinitions();
    expect(new Set(definitions.map(({ key }) => key)).size).toBe(26);
    const roots = definitions
      .filter(({ parentKey }) => parentKey === null)
      .map(({ key }) => key);
    for (const { parentKey } of definitions) {
      if (parentKey !== null) expect(roots).toContain(parentKey);
    }
  });

  it("카테고리 5개(신규 4개 포함)를 리턴한다", () => {
    const options = getCategoryOptions();

    expect(options).toEqual([
      { value: MOBILE_INVITATION_CATEGORY, label: "모바일초대장" },
      { value: "favor", label: "답례품" },
      { value: "accessory", label: "웨딩소품" },
      { value: "guestbook", label: "방명록 굿즈" },
      { value: "ceremony", label: "예식 용품" },
    ]);
  });

  it("includeAll이면 전체 옵션이 맨 앞에 추가된다", () => {
    const options = getCategoryOptions(true);

    expect(options[0]).toEqual({ value: "all", label: "전체" });
    expect(options).toHaveLength(6);
  });
});

describe("getSubCategoryOptions", () => {
  it("invitation의 서브 카테고리 2개를 label과 함께 리턴한다", () => {
    const options = getSubCategoryOptions(MOBILE_INVITATION_CATEGORY);

    expect(options).toEqual([
      { value: "wedding", label: "청첩장" },
      { value: "first-birthday", label: "돌잔치" },
    ]);
  });

  it("favor의 서브 카테고리를 label과 함께 리턴한다", () => {
    const options = getSubCategoryOptions("favor");

    expect(options).toEqual([
      { value: "candle", label: "캔들" },
      { value: "diffuser", label: "디퓨저" },
      { value: "soap", label: "비누" },
      { value: "magnet", label: "마그넷" },
      { value: "handkerchief", label: "손수건" },
      { value: "cookie", label: "수제 쿠키 세트" },
    ]);
  });

  it("ceremony의 서브 카테고리를 label과 함께 리턴한다", () => {
    const options = getSubCategoryOptions("ceremony");

    expect(options).toEqual([
      { value: "candle-holder", label: "캔들홀더" },
      { value: "escort-card", label: "에스코트 카드" },
      { value: "program-book", label: "예식 순서지" },
      { value: "aisle-runner", label: "아일 러너" },
      { value: "flower-basket", label: "화동 바구니" },
      { value: "envelope-set", label: "축의금 봉투 세트" },
      { value: "vow-book", label: "예식 문서 케이스 세트" },
    ]);
  });
});

describe("getAvailableSubCategories", () => {
  it("현재 카테고리 상품이 있는 서브카테고리만 정의 순서로 반환한다", () => {
    const products = [
      { category: "favor", subCategory: "soap" },
      { category: "favor", subCategory: "candle" },
      { category: "favor", subCategory: "soap" },
      { category: MOBILE_INVITATION_CATEGORY, subCategory: "wedding" },
      { category: "favor", subCategory: "legacy" },
    ];

    expect(getAvailableSubCategories("favor", products)).toEqual([
      "candle",
      "soap",
    ]);
  });

  it("상품이 없으면 빈 배열을 반환한다", () => {
    expect(getAvailableSubCategories("ceremony", [])).toEqual([]);
  });
});

describe("findProductCategoriesByTerm", () => {
  it("라벨에 부분일치하면 해당 카테고리 key를 리턴한다", () => {
    expect(findProductCategoriesByTerm("초대")).toEqual([
      MOBILE_INVITATION_CATEGORY,
    ]);
  });

  it("enum key에 부분일치해도 매칭한다 (영문 입력 대응)", () => {
    expect(findProductCategoriesByTerm("invit")).toEqual([
      MOBILE_INVITATION_CATEGORY,
    ]);
  });

  it("대소문자를 무시한다", () => {
    expect(findProductCategoriesByTerm("INVIT")).toEqual([
      MOBILE_INVITATION_CATEGORY,
    ]);
  });

  it("2글자 미만이면 빈 배열을 리턴한다 (오탐 방지)", () => {
    expect(findProductCategoriesByTerm("초")).toEqual([]);
    expect(findProductCategoriesByTerm("i")).toEqual([]);
  });

  it("빈 문자열이면 빈 배열을 리턴한다", () => {
    expect(findProductCategoriesByTerm("")).toEqual([]);
  });

  it("어떤 라벨/key와도 안 겹치면 빈 배열을 리턴한다", () => {
    expect(findProductCategoriesByTerm("웨딩드레스")).toEqual([]);
  });

  it("신규 카테고리 라벨도 역조회된다 (REQ-1, /api/products/search 접점)", () => {
    expect(findProductCategoriesByTerm("답례")).toEqual(["favor"]);
    expect(findProductCategoriesByTerm("ceremony")).toEqual(["ceremony"]);
  });
});

describe("findSubCategoriesByTerm", () => {
  it("라벨에 부분일치하면 해당 서브카테고리 key를 리턴한다 (부분일치 — '돌잔' -> '돌잔치')", () => {
    expect(findSubCategoriesByTerm("돌잔")).toEqual(["first-birthday"]);
  });

  it("완전히 일치하는 라벨도 매칭한다", () => {
    expect(findSubCategoriesByTerm("청첩장")).toEqual(["wedding"]);
  });

  it("대소문자를 무시한다 (enum key 대문자)", () => {
    expect(findSubCategoriesByTerm("WEDD")).toEqual(["wedding"]);
  });

  it("enum key에 부분일치해도 매칭한다", () => {
    expect(findSubCategoriesByTerm("wedd")).toEqual(["wedding"]);
  });

  it("2글자 미만이면 빈 배열을 리턴한다 (가드 없으면 '청첩장'에 매칭됐을 '장')", () => {
    expect(findSubCategoriesByTerm("장")).toEqual([]);
  });

  it("어떤 라벨/key와도 안 겹치면 빈 배열을 리턴한다", () => {
    expect(findSubCategoriesByTerm("웨딩드레스")).toEqual([]);
  });

  it("신규 서브카테고리 라벨도 역조회된다 (REQ-1)", () => {
    expect(findSubCategoriesByTerm("캔들")).toEqual([
      "candle",
      "candle-holder",
    ]);
  });
});
