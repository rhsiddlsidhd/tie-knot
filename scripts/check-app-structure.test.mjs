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

function check(t, status, paths) {
  const cwd = mkdtempSync(join(tmpdir(), "app-structure-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const name of paths) {
    const file = join(cwd, "src", name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, "");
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
