// productType이 없는 기존 상품과 주문에 값을 채운다. 이 필드를 쓰는 코드를 배포하기 전에 실행한다.
//
//   확인만: node --env-file=.env.local scripts/backfill-product-type.mjs
//   저장:   node --env-file=.env.local scripts/backfill-product-type.mjs --write
//
// 이미 값이 있는 문서는 건드리지 않으므로 여러 번 실행해도 결과가 같다.
import mongoose from "mongoose";

const TARGETS = [
  {
    collection: "products",
    categoryField: "category",
    typeField: "productType",
  },
  {
    collection: "orders",
    categoryField: "product.category",
    typeField: "product.productType",
  },
];

// 카테고리 값을 바꾸기 전과 후에 모두 맞게 판단하도록 옛 값과 새 값을 함께 본다.
const DIGITAL_CATEGORIES = ["mobile-invitation", "invitation"];

const shouldWrite = process.argv.includes("--write");
const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error("MONGODB_URI가 없습니다.");
  process.exit(1);
}

await mongoose.connect(uri);
try {
  const { db } = mongoose.connection;
  console.log(
    `DB: ${db.databaseName} / ${shouldWrite ? "저장" : "확인만(저장하지 않음)"}`,
  );

  for (const { collection, categoryField, typeField } of TARGETS) {
    const documents = db.collection(collection);
    const missingType = { [typeField]: { $exists: false } };
    const filters = {
      digital: { ...missingType, [categoryField]: { $in: DIGITAL_CATEGORIES } },
      physical: {
        ...missingType,
        [categoryField]: { $type: "string", $nin: DIGITAL_CATEGORIES },
      },
    };

    for (const [productType, filter] of Object.entries(filters)) {
      const count = shouldWrite
        ? (
            await documents.updateMany(filter, {
              $set: { [typeField]: productType },
            })
          ).modifiedCount
        : await documents.countDocuments(filter);
      console.log(`${collection} ${productType}: ${count}건`);
    }

    // 카테고리가 없으면 종류를 정할 수 없으므로 채우지 않고 알린다.
    const undecided = await documents.countDocuments({
      ...missingType,
      [categoryField]: { $not: { $type: "string" } },
    });
    if (undecided > 0) {
      console.error(`${collection} 카테고리 없음: ${undecided}건, 직접 확인`);
      process.exitCode = 1;
    }
  }
} finally {
  await mongoose.disconnect();
}
