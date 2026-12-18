import assert from "node:assert/strict";
import { test } from "node:test";
import { checkTier } from "./check-component-tier-shape.mjs";

test("전환기에는 기존 컴포넌트 폴더와 직속 컴포넌트 및 형제 테스트를 함께 허용한다", () => {
  for (const tier of ["molecules", "organisms", "templates"]) {
    assert.deepEqual(
      checkTier(
        tier,
        ["X.tsx", "X.test.tsx", "X.integration.test.ts"],
        ["Card"],
      ),
      [],
    );
  }
});

test("직속 일반 파일, 잘못된 이름과 대상이 없는 테스트를 거부한다", () => {
  for (const name of [
    "index.ts",
    "Card.ts",
    "bad-name.tsx",
    "cardView.tsx",
    "Card.stories.tsx",
    "Other.test.ts",
    "Other.integration.test.tsx",
  ]) {
    const problems = checkTier("molecules", ["Card.tsx", name], ["Other"]);
    assert.equal(problems.length, 1, name);
    assert.ok(problems[0].includes(name));
  }
});

test("ui와 atoms는 계속 하위 폴더를 금지한다", () => {
  for (const tier of ["ui", "atoms"]) {
    assert.equal(checkTier(tier, ["logo.tsx"], ["Logo"]).length, 1);
  }
});
