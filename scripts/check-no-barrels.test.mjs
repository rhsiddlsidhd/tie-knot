import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  openSync,
  closeSync,
  readFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

test("test 아래 배럴은 기존 컴포넌트 예외와 같은 모양이어도 거부한다", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "barrels-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const component = "ui/components/molecules/Card/index.ts";
  for (const file of [
    `src/${component}`,
    `test/${component}`,
    "test/support/factories/index.tsx",
    "test/support/index.mjs",
  ]) {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    writeFileSync(join(cwd, file), 'export { Card } from "./Card";');
  }
  const log = join(cwd, "output.log");
  const fd = openSync(log, "w");
  const result = spawnSync(
    process.execPath,
    [join(import.meta.dirname, "check-no-barrels.mjs")],
    { cwd, stdio: ["ignore", fd, fd] },
  );
  closeSync(fd);
  const output = readFileSync(log, "utf8");
  assert.ifError(result.error);
  assert.equal(result.status, 1, output);
  assert.match(output, /test\/support\/factories\/index\.tsx/);
  assert.match(output, /test\/support\/index\.mjs/);
  assert.ok(output.includes(`test/${component}`));
  assert.ok(!output.includes(`src/${component}`));
});
