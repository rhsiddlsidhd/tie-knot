import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  closeSync,
  openSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
  new URL("./check-test-pairs.mjs", import.meta.url),
);
const implementation = "export function run() {}";

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), "test-pairs-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, "scripts"));
  const baseline = join(cwd, "scripts/test-pairs-baseline.json");
  function add(name, code = implementation) {
    const file = join(cwd, "src", name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, code);
  }
  const nodeArgs = [];
  function injectGitError(stderr) {
    const stub = join(cwd, "git-error.cjs");
    writeFileSync(
      stub,
      `require("node:child_process").execFileSync = () => {
        const stderr = ${JSON.stringify(stderr)};
        throw Object.assign(new Error(stderr), { stderr });
      };`,
    );
    nodeArgs.push("--require", stub);
  }
  function run(status, ...args) {
    const log = join(cwd, "output.log");
    const fd = openSync(log, "w");
    const result = spawnSync(process.execPath, [...nodeArgs, script, ...args], {
      cwd,
      stdio: ["ignore", fd, fd],
    });
    closeSync(fd);
    assert.ifError(result.error);
    const output = readFileSync(log, "utf8");
    assert.equal(result.status, status, output);
    return output;
  }
  function update() {
    run(0, "--update-baseline");
    return JSON.parse(readFileSync(baseline, "utf8"));
  }
  function compareBase(status, files) {
    const base = join(cwd, "base.json");
    writeFileSync(base, JSON.stringify(files));
    return run(status, "--base-file", base);
  }
  return { add, run, update, compareBase, injectGitError };
}

test("화면 특수 파일, shadcn 원본, 선언 파일과 별도 시나리오는 제외한다", (t) => {
  const { add, update } = fixture(t);
  for (const name of [
    "page",
    "layout",
    "loading",
    "error",
    "global-error",
    "not-found",
    "template",
    "default",
  ]) {
    add(`app/(shop)/${name}.tsx`);
  }
  for (const name of [
    "ui/components/ui/nested/button.tsx",
    "env.d.ts",
    "a.spec.ts",
    "b.contract.test.ts",
    "c.smoke.test.tsx",
    "other.js",
  ])
    add(name);
  assert.deepEqual(update(), []);
});

test("src/app 밖의 화면 특수 파일과 같은 이름의 실행 코드도 검사한다", (t) => {
  const { add, update } = fixture(t);
  add("lib/page.ts");
  add("domain/error.ts", "class AppError extends Error {}");
  add("application/layout.tsx");
  add("domain/page.ts", 'const title = "결제";');
  assert.deepEqual(update(), [
    "src/application/layout.tsx",
    "src/domain/error.ts",
    "src/lib/page.ts",
  ]);
});

test("타입 전용과 순수 상수는 파일명에 관계없이 제외한다", (t) => {
  const { add, update } = fixture(t);
  add(
    "shape.ts",
    'import type { A } from "./a"; type B = A; export interface C { cb: () => void } export { type A }; export type { B };',
  );
  add(
    "values.tsx",
    'import { id } from "./id"; type T = unknown; const n = -1, s = `id-${id}`; export const a = { id, s, b: [n, true, null, "x"] } as const satisfies T; export { n }; export * from "./more";',
  );
  assert.deepEqual(update(), []);
});

test("라우트, 배럴, 프로젝트 UI와 실행 코드가 섞인 파일은 검사한다", (t) => {
  const { add, update } = fixture(t);
  const files = {
    "app/api/route.ts": 'export { GET } from "./handler";',
    "lib/index.ts": 'export * from "./other";',
    "ui/components/atoms/Button.tsx": implementation,
    "_types/data.ts": "interface T {} function f() {}",
    "_constants/a.ts": "const a = { b: [() => 1] } as const;",
    "b.ts": "const b = [ { x: make() } ] satisfies T;",
    "c.ts": "const c = `id-${getId()}`;",
    "d.ts": "const d = { method() {} };",
    "e.ts": "const e = class {};",
    "f.ts": "const f = function() {};",
    "g.ts": "const g = new Map();",
    "h.ts": "const h = { [key()]: 1 };",
    "i.ts": "let i = 1;",
  };
  for (const [name, code] of Object.entries(files)) add(name, code);
  assert.deepEqual(
    update(),
    Object.keys(files)
      .map((name) => "src/" + name)
      .sort(),
  );
});

test("같은 폴더의 정확한 기본·통합 테스트를 양쪽 확장자로 인정한다", (t) => {
  const { add, update } = fixture(t);
  add("a/b.schema.ts");
  add("a/b.schema.test.tsx");
  add("a/b.schema.integration.test.ts");
  add("view.tsx");
  add("view.test.ts");
  add("nested/f.ts");
  add("nested/f.integration.test.tsx");
  add("app/page.tsx");
  add("app/page.test.ts");
  assert.deepEqual(update(), []);
});

test("부분 일치, 관점, 옛 접미사와 다른 폴더는 짝이 아니며 고아도 보고한다", (t) => {
  const { add, update } = fixture(t);
  const files = [
    "a.ts",
    "ab.test.ts",
    "a.empty.test.tsx",
    ...["unit", "component"].map((tier) => `a.${tier}.test.ts`),
    "other/a.test.ts",
    "gone.integration.test.ts",
  ];
  for (const name of files) add(name);
  assert.deepEqual(update(), files.map((name) => "src/" + name).sort());
});

test("같은 이름의 ts와 tsx가 테스트 하나를 공유할 수 없다", (t) => {
  const { add, run } = fixture(t);
  add("a.ts");
  add("a.tsx");
  add("a.test.ts");
  const output = run(1, "--update-baseline");
  assert.match(output, /src\/a\.test\.ts/);
  assert.match(output, /src\/a\.tsx/);
});

test("기존 부채는 허용하고 새 누락과 고아는 경로와 기대 파일명을 출력한다", (t) => {
  const { add, run, update } = fixture(t);
  add("old.ts");
  update();
  assert.match(run(0), /부채/);
  add("new.tsx");
  add("gone.integration.test.ts");
  const output = run(1);
  for (const name of [
    "src/new.tsx",
    "new.test.ts",
    "new.integration.test.ts",
    "src/gone.integration.test.ts",
    "gone.ts",
  ])
    assert.ok(output.includes(name), output);
  run(1, "--update-baseline");
});

test("해소된 두 종류의 부채를 지우도록 안내하고 갱신 후 통과한다", (t) => {
  const { add, run, update } = fixture(t);
  add("x.ts");
  add("y.test.ts");
  update();
  add("x.test.tsx");
  add("y.tsx");
  const output = run(1);
  assert.match(output, /해소/);
  assert.match(output, /src\/x\.ts/);
  assert.match(output, /src\/y\.test\.ts/);
  assert.match(output, /--update-baseline/);
  assert.deepEqual(update(), []);
  run(0);
});

test("기준 브랜치의 baseline을 유지하거나 줄일 수 있다", (t) => {
  const { add, update, compareBase } = fixture(t);
  add("old.ts");
  update();
  compareBase(0, ["src/old.ts"]);
  compareBase(0, ["src/old.ts", "src/resolved.ts"]);
});

test("baseline 개수가 같아도 기준에 없던 경로를 추가하면 실패한다", (t) => {
  const { add, update, compareBase } = fixture(t);
  add("new.ts");
  update();
  assert.match(compareBase(1, ["src/old.ts"]), /baseline.*src\/new\.ts/);
});

test("빈 기준 목록에 고아 테스트를 추가하면 실패한다", (t) => {
  const { add, update, compareBase } = fixture(t);
  add("gone.test.ts");
  update();
  assert.match(compareBase(1, []), /baseline.*src\/gone\.test\.ts/);
});

for (const reason of ["exists on disk, but not in", "does not exist in"]) {
  test(`기준 ref에 baseline이 없으면 증가 검사만 생략한다 (${reason})`, (t) => {
    const { add, update, run, injectGitError } = fixture(t);
    add("old.ts");
    update();
    injectGitError(
      `fatal: path 'scripts/test-pairs-baseline.json' ${reason} 'main'`,
    );
    assert.match(
      run(0, "--base", "main"),
      /기준 baseline 없음 — 증가 검사 생략/,
    );
    add("new.ts");
    assert.match(run(1, "--base", "main"), /신규.*new\.ts/);
  });
}

for (const stderr of [
  "fatal: invalid object name 'main'.",
  "fatal: not a git repository",
]) {
  test(`기준 baseline 조회 오류를 전파한다 (${stderr})`, (t) => {
    const { add, update, run, injectGitError } = fixture(t);
    add("old.ts");
    update();
    injectGitError(stderr);
    assert.ok(run(1, "--base", "main").includes(stderr));
  });
}
