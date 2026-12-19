import assert from "node:assert/strict";
import { test } from "node:test";
import { checkTier } from "./check-component-tier-shape.mjs";

test("직속 컴포넌트 및 형제 테스트를 허용한다", () => {
  for (const tier of ["atoms", "molecules", "organisms", "templates"]) {
    assert.deepEqual(
      checkTier(tier, ["X.tsx", "X.test.tsx", "X.integration.test.ts"], []),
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
    const problems = checkTier("molecules", ["Card.tsx", name], []);
    assert.equal(problems.length, 1, name);
    assert.ok(problems[0].includes(name));
  }
});

test("모든 계층에서 하위 폴더를 거부한다", () => {
  for (const tier of ["ui", "atoms", "molecules", "organisms", "templates"]) {
    assert.equal(checkTier(tier, [], ["Card"]).length, 1, tier);
  }
});

test("kebab-case 파일명은 shadcn 원본에만 허용한다", () => {
  assert.deepEqual(checkTier("ui", ["alert-dialog.tsx"], []), []);
  assert.equal(checkTier("atoms", ["app-image.tsx"], []).length, 1);
});
