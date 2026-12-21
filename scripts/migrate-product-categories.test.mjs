import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  closeSync,
  openSync,
  readFileSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const applyArgs = ["--apply", "--expect-db", "catalog"];
const testUri = "mongodb://user:hidden@local.test/catalog";

function runMigration(
  t,
  {
    orphaned = 0,
    unmapped = [],
    partial,
    args = ["--target", "production", ...applyArgs],
    env,
  } = {},
) {
  const cwd = mkdtempSync(join(tmpdir(), "category-cli-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  symlinkSync(
    join(import.meta.dirname, "../node_modules"),
    join(cwd, "node_modules"),
    "dir",
  );
  mkdirSync(join(cwd, "scripts"));
  mkdirSync(join(cwd, "src/server/db"), { recursive: true });
  mkdirSync(join(cwd, "src/server/data"));
  const script = "scripts/migrate-product-categories.mjs";
  copyFileSync(join(import.meta.dirname, "..", script), join(cwd, script));
  copyFileSync(
    join(import.meta.dirname, "../src/server/db/connect.ts"),
    join(cwd, "src/server/db/connect.ts"),
  );
  mkdirSync(join(cwd, "test/support/setup"), { recursive: true });
  writeFileSync(join(cwd, "test/support/setup/server-only.ts"), "export {};");
  writeFileSync(
    join(cwd, "mongo.mjs"),
    `
    import mongoose from "mongoose";
    mongoose.connect = async (uri) => {
      const target = new URL(uri);
      return { connection: { host: target.hostname, name: target.pathname.slice(1) } };
    };
  `,
  );
  writeFileSync(
    join(cwd, "src/server/data/category.ts"),
    `
    export const syncCategories = async () => { console.error("SYNC"); return { orphaned: ${orphaned} }; };
    export class ProductCategoryMigrationError extends Error {
      partial = ${JSON.stringify(partial)};
    }
    export const migrateProductCategories = async () => {
      console.error("MIGRATE");
      if (${!!partial}) throw new ProductCategoryMigrationError("갱신 실패");
      return { unmapped: ${JSON.stringify(unmapped)} };
    };
  `,
  );
  const stdout = openSync(join(cwd, "stdout"), "w");
  const stderr = openSync(join(cwd, "stderr"), "w");
  const result = spawnSync(
    process.execPath,
    ["--import", "./mongo.mjs", script, ...args],
    {
      env: {
        MONGODB_URI: "mongodb://user:secret@mongo.test/catalog",
        ...env,
      },
      cwd,
      stdio: ["ignore", stdout, stderr],
    },
  );
  closeSync(stdout);
  closeSync(stderr);
  assert.ifError(result.error);
  return {
    status: result.status,
    stdout: readFileSync(join(cwd, "stdout"), "utf8"),
    stderr: readFileSync(join(cwd, "stderr"), "utf8"),
  };
}

test("접속 호스트와 DB명은 stderr에, 결과 JSON만 stdout에 쓴다", (t) => {
  const { status, stdout, stderr } = runMigration(t);
  assert.equal(status, 0, stderr);
  assert.match(stderr, /MONGODB_URI/);
  assert.match(stderr, /mongo\.test/);
  assert.match(stderr, /catalog/);
  assert.deepEqual(JSON.parse(stdout), { orphaned: 0, unmapped: [] });
});

test("고아 분류가 있어도 상품을 이관하고 종료 코드 1로 보고한다", (t) => {
  const { status, stdout } = runMigration(t, { orphaned: 2 });
  assert.equal(status, 1);
  assert.deepEqual(JSON.parse(stdout), { orphaned: 2, unmapped: [] });
});

test("미매핑 상품을 출력하고 종료 코드 1로 보고한다", (t) => {
  const { status, stdout } = runMigration(t, {
    unmapped: [{ productId: "p1" }],
  });
  assert.equal(status, 1);
  assert.deepEqual(JSON.parse(stdout), {
    orphaned: 0,
    unmapped: [{ productId: "p1" }],
  });
});

for (const args of [
  [],
  ["--target", "production", "--apply"],
  ["--target", "production", "--expect-db", "catalog"],
  ["--target", "production", "--apply", "--expect-db", "other"],
  ["--target", "production", ...applyArgs, "--expect-db", "catalog"],
]) {
  test(`실행 확인이 없거나 DB명이 다르면 쓰지 않고 대상과 계획만 표시한다 (${args.join(" ")})`, (t) => {
    const { status, stdout, stderr } = runMigration(t, { args });
    assert.equal(status, 2, stderr);
    assert.equal(stdout, "");
    assert.match(stderr, /mongo\.test\/catalog/);
    assert.match(stderr, /분류 동기화.*상품.*이관/);
    assert.doesNotMatch(stderr, /SYNC|MIGRATE|secret/);
  });
}

for (const args of [
  applyArgs,
  ["--target", "staging", ...applyArgs],
  ["--target", "test", "--target", "production", ...applyArgs],
  ["--target", "test", "--apply", "--expect-db"],
]) {
  test(`실행 인자가 잘못되면 쓰기를 차단한다 (${args.join(" ")})`, (t) => {
    const { status, stdout, stderr } = runMigration(t, {
      args,
      env: { MONGO_TEST_URI: testUri },
    });
    assert.equal(status, 2, stderr);
    assert.equal(stdout, "");
    assert.match(stderr, /--target/);
    assert.doesNotMatch(stderr, /SYNC|MIGRATE|secret|hidden/);
  });
}

for (const [target, variable, host] of [
  ["test", "MONGO_TEST_URI", "local.test"],
  ["production", "MONGODB_URI", "mongo.test"],
]) {
  const args = ["--target", target, ...applyArgs];
  test(`DB명이 같아도 --target ${target} 지정 시 ${variable}로 접속해 이관한다`, (t) => {
    const { status, stdout, stderr } = runMigration(t, {
      args,
      env: { MONGO_TEST_URI: testUri },
    });
    assert.equal(status, 0, stderr);
    assert.ok(stderr.includes(variable));
    assert.ok(stderr.includes(`${host}/catalog`));
    assert.doesNotMatch(stderr, /secret|hidden/);
    assert.deepEqual(JSON.parse(stdout), { orphaned: 0, unmapped: [] });
  });

  for (const uri of [undefined, "", "   "]) {
    test(`${variable}가 ${JSON.stringify(uri)}이면 다른 URI가 있어도 연결하지 않는다`, (t) => {
      const { status, stdout, stderr } = runMigration(t, {
        args,
        env: { MONGO_TEST_URI: testUri, [variable]: uri },
      });
      assert.equal(status, 2, stderr);
      assert.equal(stdout, "");
      assert.ok(stderr.includes(variable));
      assert.doesNotMatch(stderr, /Connected|SYNC|MIGRATE|secret|hidden/);
    });
  }
}

test("이관 예외가 발생하면 동기화 결과와 부분 결과를 stdout에 쓰고 코드 1로 종료한다", (t) => {
  const partial = {
    processed: 2,
    changed: 1,
    failedProductId: "p3",
    unmapped: [{ productId: "p2" }],
  };
  const { status, stdout } = runMigration(t, { orphaned: 1, partial });
  assert.equal(status, 1);
  assert.ok(stdout, "부분 결과 JSON이 없습니다");
  assert.deepEqual(JSON.parse(stdout), { orphaned: 1, ...partial });
});

test("고아 분류와 미매핑 상품 없이 첫 갱신이 실패해도 부분 결과와 종료 코드 1을 반환한다", (t) => {
  const { status, stdout } = runMigration(t, {
    orphaned: 0,
    partial: { processed: 0, changed: 0, failedProductId: "p1", unmapped: [] },
  });
  assert.deepEqual(JSON.parse(stdout), {
    orphaned: 0,
    processed: 0,
    changed: 0,
    failedProductId: "p1",
    unmapped: [],
  });
  assert.equal(status, 1);
});
