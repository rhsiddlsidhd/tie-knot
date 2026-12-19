import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  closeSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
  new URL("./check-app-structure.mjs", import.meta.url),
);

function check(t, status, files) {
  const cwd = mkdtempSync(join(tmpdir(), "app-structure-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const paths = Array.isArray(files) ? files : Object.keys(files);
  for (const name of paths) {
    const file = join(cwd, "src", name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, files[name] ?? "");
  }
  const log = join(cwd, "output.log");
  const fd = openSync(log, "w");
  const result = spawnSync(process.execPath, [script], {
    cwd,
    stdio: ["ignore", fd, fd],
  });
  closeSync(fd);
  assert.ifError(result.error);
  const output = readFileSync(log, "utf8");
  assert.equal(result.status, status, output);
  return output;
}

test("루트 layout의 Toaster와 하위 layout의 주석은 허용한다", (t) => {
  const files = {
    "app/layout.tsx": "export default () => <Toaster />;",
    "app/(shop)/layout.tsx": "export default () => <>{/* <Toaster /> */}</>;",
  };
  check(t, 0, files);
});

test("하위 layout에서 Toaster를 렌더링하는 파일을 모두 보고한다", (t) => {
  const files = {
    "app/(public)/layout.tsx": "export default () => <Toaster />;",
    "app/(admin)/admin/layout.tsx":
      'import { Toaster as Alerts } from "sonner"; export default () => <Alerts></Alerts>;',
    "app/shop/layout.tsx": "export default () => <Sonner.Toaster />;",
  };
  const output = check(t, 1, files);
  for (const file of Object.keys(files)) {
    assert.ok(output.includes("src/" + file), output);
  }
  assert.match(output, /Toaster/);
});

test("허용된 private 폴더와 api 아래 route.ts를 허용한다", (t) => {
  check(t, 0, [
    "app/_components/Button.tsx",
    "app/(shop)/[id]/_hooks/useCart.ts",
    "app/_types/order.ts",
    "app/_constants/options.ts",
    "app/_utils/price.ts",
    "app/_file.ts",
    "app/api/route.ts",
    "app/api/orders/[id]/route.ts",
    "lib/_other/route.ts",
  ]);
});

test("깊이에 관계없이 허용 목록 밖의 private 폴더를 모두 보고한다", (t) => {
  const output = check(t, 1, [
    "app/_containers/Form.tsx",
    "app/(shop)/[id]/_components/_lib/value.ts",
  ]);
  assert.ok(output.includes("src/app/_containers"), output);
  assert.ok(output.includes("src/app/(shop)/[id]/_components/_lib"), output);
});

test("src/app/api 경계를 벗어난 route.ts를 모두 보고한다", (t) => {
  const files = [
    "app/route.ts",
    "app/api-v2/route.ts",
    "app/shop/api/route.ts",
  ];
  const output = check(t, 1, files);
  for (const file of files) assert.ok(output.includes("src/" + file), output);
});

test("app 내부 alias import와 mock을 모두 거부한다", (t) => {
  const files = {
    "app/page.tsx": 'import "@/app";',
    "app/layout.tsx": 'export { A } from "@/app/_components/A";',
    "app/page.test.tsx": 'vi.mock("@/app/page");',
    "app/_utils/load.ts": 'const load = () => import("@/app/page");',
    "app/_types/page.ts": 'type Page = typeof import("@/app/page");',
  };
  const output = check(t, 1, files);
  for (const file of Object.keys(files))
    assert.ok(output.includes(file), output);
  assert.match(output, /@\/app/);
});

test("자식·형제·다른 그룹의 private 참조를 모두 거부한다", (t) => {
  const files = {
    "app/shop/layout.tsx": 'import "./products/_components/List";',
    "app/shop/products/page.tsx": 'import "../orders/_hooks/useOrders";',
    "app/shop/products/page.test.tsx":
      'vi.mock("../../(account)/_utils/order");',
    "app/shop/products/_utils/list.ts":
      'export * from "../../orders/_constants/options";',
    "app/shops/page.tsx": 'import type { A } from "../shop/_types/a";',
  };
  const output = check(t, 1, files);
  for (const file of Object.keys(files))
    assert.ok(output.includes(file), output);
  assert.match(output, /private/);
});

test("자기·조상 private, 외부 alias와 경로처럼 보이는 일반 문자열은 허용한다", (t) => {
  check(t, 0, {
    "app/shop/[id]/_components/Card.tsx": `
      import "../_utils/name";
      import "../../_components/Price";
      import "../../../_constants/options";
      import "@/domain/product";
      const example = "@/app/page";
      // import "../../other/_hooks/useList";
    `,
    "app/shop/template.tsx": "",
  });
});

test("app 어디서든 Template 이름 소스와 형제 테스트를 거부한다", (t) => {
  const files = [
    "app/HomeTemplate.tsx",
    "app/shop/ArticleTemplate.mdx",
    "app/shop/_components/ListTemplate.test.tsx",
  ];
  const output = check(t, 1, files);
  for (const file of files) assert.ok(output.includes(file), output);
});
