import assert from "node:assert/strict";
import { test } from "node:test";
import { ESLint } from "eslint";

const atoms = "src/ui/components/atoms";
const templates = "src/ui/components/templates";
const probeFiles = [
  `${atoms}/LintProbe.tsx`,
  `${atoms}/LintProbe.test.tsx`,
  `${atoms}/lint-probe.test.tsx`,
  `${atoms}/lintProbe.tsx`,
  `${templates}/LintProbe/LintProbe.tsx`,
  `${templates}/LintProbe/LintProbe.test.tsx`,
  "src/core/domain/lint-probe.ts",
  "src/ui/components/molecules/LintProbe.tsx",
];

// 가상 파일에만 기본 TypeScript 프로젝트를 사용한다.
const eslint = new ESLint({
  overrideConfig: {
    languageOptions: {
      parserOptions: { projectService: { allowDefaultProject: probeFiles } },
    },
  },
});

async function check(filePath, code, expected = []) {
  const [result] = await eslint.lintText(code, { filePath });
  assert.deepEqual(
    result.messages.map((message) => message.ruleId),
    expected,
    JSON.stringify(result.messages),
  );
}

test("atom의 PascalCase와 형제 테스트는 허용하고 camelCase는 거부한다", async () => {
  await check(`${atoms}/LintProbe.tsx`, "");
  await check(`${atoms}/LintProbe.test.tsx`, 'import "./LintProbe";');
  await check(`${atoms}/lint-probe.test.tsx`, 'import "./lint-probe";');
  await check(`${atoms}/lintProbe.tsx`, "", [
    "check-file/filename-naming-convention",
  ]);
});

test("atom과 template은 같은 계층을 가져올 수 없고 테스트는 자기 대상만 가져온다", async () => {
  for (const dir of [atoms, `${templates}/LintProbe`]) {
    const source = `${dir}/LintProbe.tsx`;
    const testFile = `${dir}/LintProbe.test.tsx`;
    await check(testFile, 'import "./LintProbe";');
    const other = dir === atoms ? "./Other" : "../Other";
    const alias =
      dir === atoms
        ? "@/ui/components/atoms/Other"
        : "@/ui/components/templates/Other";
    await check(source, `import "${other}";`, ["project/no-same-tier-import"]);
    await check(testFile, `import "${alias}";`, [
      "project/no-same-tier-import",
    ]);
  }
  await check(
    `${templates}/LintProbe/LintProbe.test.tsx`,
    'import "@/ui/components/templates/LintProbe/LintProbe";',
  );
  await check(
    `${templates}/LintProbe/LintProbe.tsx`,
    'import "@/ui/components/atoms/Other";',
  );
});

test("도메인 공개 함수와 조건 boolean 외의 공개 변수는 UPPER_CASE를 유지한다", async () => {
  const file = "src/core/domain/lint-probe.ts";
  await check(
    file,
    `
    const calculateTotal = () => 1;
    const getPrice = function () { return 1; };
    const isOpen = true, hasItems = false, canEdit = true, shouldRetry = false;
    const LIMIT = 1;
    export { calculateTotal, getPrice, isOpen, hasItems, canEdit, shouldRetry, LIMIT };
  `,
  );
  for (const value of ["isOpen = 1", "limit = 1", "active = true"]) {
    const name = value.split(" ")[0];
    await check(file, `const ${value}; export { ${name} };`, [
      "@typescript-eslint/naming-convention",
    ]);
  }
});

test("함수 선언도 컴포넌트 이름과 분리 export 규칙을 지킨다", async () => {
  const file = "src/ui/components/molecules/LintProbe.tsx";
  await check(file, "function LintProbe() {} export { LintProbe };");
  await check(file, "function lintProbe() {} export { lintProbe };", [
    "@typescript-eslint/naming-convention",
  ]);
  await check(file, "export function LintProbe() {}", ["no-restricted-syntax"]);
});

test("전역과 Next.js 예외 블록 모두 enum을 차단하고 설정 export 예외를 유지한다", async () => {
  for (const file of [
    "src/core/domain/lint-probe.ts",
    "src/app/layout.tsx",
    "src/proxy.ts",
  ]) {
    await check(file, "enum Status { Open } export { Status };", [
      "no-restricted-syntax",
    ]);
    await check(file, "export const OTHER = 1;", ["no-restricted-syntax"]);
  }
  await check("src/app/layout.tsx", 'export const runtime = "nodejs";');
  await check("src/proxy.ts", "export const config = {};");
});

test("E2E 초기화를 우회하는 Playwright test 값 import는 fixtures.ts에서만 허용한다", async () => {
  const file = "test/e2e/core.spec.ts";
  const base =
    'import { test as base } from "@playwright/test"; export { base };';
  await check(
    file,
    'import { test } from "@playwright/test"; export { test };',
    ["no-restricted-imports"],
  );
  await check(file, 'import test from "@playwright/test"; export { test };', [
    "no-restricted-imports",
  ]);
  await check(file, base, ["no-restricted-imports"]);
  await check("test/e2e/fixtures.ts", base);
  await check(file, 'import { test } from "./fixtures"; export { test };');
  await check(
    file,
    'import { expect, type Page } from "@playwright/test"; export { expect, type Page };',
  );
  await check(
    file,
    'import type { test } from "@playwright/test"; export type { test };',
  );
});
