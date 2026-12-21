// --target test는 MONGO_TEST_URI, --target production은 MONGODB_URI를 사용한다.
// --target만 지정해 접속 대상과 변경 계획을 확인한 뒤 실행한다.
// node scripts/migrate-product-categories.mjs --target test --apply --expect-db <DB명> > result.json
// stderr에서 접속 대상을 확인한다. 미매핑 상품이나 고아 분류가 있으면 종료 코드는 1이다.
import { parseArgs } from "node:util";
import { resolve } from "node:path";
import { createJiti } from "jiti";
import mongoose from "mongoose";

const load = createJiti(import.meta.url, {
  alias: {
    "@": resolve(import.meta.dirname, "../src"),
    "server-only": resolve(
      import.meta.dirname,
      "../test/support/setup/server-only.ts",
    ),
  },
});
const { dbConnect } = load("@/server/db/connect");

function parseOptions() {
  try {
    return parseArgs({
      options: {
        target: { type: "string", multiple: true },
        apply: { type: "boolean" },
        "expect-db": { type: "string", multiple: true },
      },
    }).values;
  } catch {
    return null;
  }
}

function resolveUriVariable({ target, apply }) {
  if (target?.length === 1) {
    if (target[0] === "test") return "MONGO_TEST_URI";
    if (target[0] === "production") return "MONGODB_URI";
  }
  // 인자 없는 미리보기는 접속 후보가 하나일 때만 허용한다.
  if (!target && !apply) {
    const configured = ["MONGO_TEST_URI", "MONGODB_URI"].filter((name) =>
      process.env[name]?.trim(),
    );
    if (configured.length === 1) return configured[0];
  }
  return null;
}

async function migrate() {
  const options = parseOptions();
  const variable = options && resolveUriVariable(options);
  const plan =
    "변경 예정: 분류 동기화 및 상품 분류 이관. 쓰려면 --target test|production --apply --expect-db <접속 DB명>이 필요합니다.";
  if (!variable || !process.env[variable]?.trim()) {
    if (variable) console.error(`${variable}가 설정되지 않았습니다.`);
    console.error(plan);
    process.exitCode = 2;
    return;
  }

  console.error(`접속 환경 변수: ${variable}`);
  if (variable === "MONGO_TEST_URI") delete process.env.MONGODB_URI;
  else delete process.env.MONGO_TEST_URI;
  const { connection } = await dbConnect();
  console.error(`MongoDB ${connection.host}/${connection.name}`);
  const expected = options["expect-db"];
  if (
    !options.apply ||
    expected?.length !== 1 ||
    expected[0] !== connection.name
  ) {
    console.error(plan);
    process.exitCode = 2;
    return;
  }

  // 모델 등록 시 컬렉션과 인덱스가 생성될 수 있어 대상 확인 뒤에 로드한다.
  const {
    syncCategories,
    migrateProductCategories,
    ProductCategoryMigrationError,
  } = load("@/server/data/category");
  const { orphaned } = await syncCategories();
  const report = await migrateProductCategories().catch((error) => {
    if (!(error instanceof ProductCategoryMigrationError)) throw error;
    console.error(error);
    process.exitCode = 1;
    return error.partial;
  });
  process.stdout.write(JSON.stringify({ ...report, orphaned }) + "\n");
  if (report.unmapped.length || orphaned) process.exitCode = 1;
}

try {
  // 연결 로그를 포함한 진단 메시지와 결과 JSON을 분리한다.
  console.log = console.error;
  await migrate();
} finally {
  await mongoose.disconnect();
}
