// 저장된 상품의 category·subCategory와 주문의 product.category를 새 카테고리 값으로 바꾼다.
//
//   확인만: node --env-file=.env.local scripts/migrate-product-category.mjs
//   저장:   node --env-file=.env.local scripts/migrate-product-category.mjs --write
//
// 새 값을 쓰는 코드를 운영에 배포한 직후에 실행한다. 옛 코드는 새 값을 읽지 못하고 새 코드는
// 옛 값을 읽지 못하며, 로컬과 운영이 같은 DB를 쓴다.
// 옛 값을 가진 문서만 바꾸므로 여러 번 실행하거나 중간에 끊긴 뒤 다시 실행해도 결과가 같다.
// productType과 updatedAt은 바꾸지 않는다.
//
// 저장을 마치면 운영을 다시 배포한다. 고객 센터처럼 빌드할 때 만든 화면은 옛 값으로 만든 메뉴를
// 다음 배포까지 계속 보여준다. 저장한 뒤에는 새 값을 읽지 못하는 옛 배포로 되돌리지 않는다.
import { createJiti } from "jiti";
import mongoose from "mongoose";

// 허용 값은 앱이 쓰는 카테고리 트리에서 읽는다.
const load = createJiti(import.meta.url);
const { PRODUCT_CATEGORIES, SUB_CATEGORY_MAP } = await load.import(
  "../src/domain/product-category.ts",
);

const OLD_INVITATION = "mobile-invitation";
const NEW_INVITATION = "invitation";

// 서브카테고리는 자기 카테고리 안에서만 바꾼다. 초대장은 카테고리를 바꾸기 전과 후를 모두 본다.
const SUB_CATEGORY_RENAMES = [
  {
    categories: [OLD_INVITATION, NEW_INVITATION],
    from: "wedding",
    to: "mobile-wedding-invitation",
  },
  { categories: ["guestbook"], from: "book", to: "paper-guestbook" },
  { categories: ["ceremony"], from: "envelope-set", to: "reception-supplies" },
  { categories: ["ceremony"], from: "vow-book", to: "document-case" },
];

const CHANGES = [
  ...SUB_CATEGORY_RENAMES.map(({ categories, from, to }) => ({
    collection: "products",
    label: `products subCategory ${from} → ${to}`,
    filter: { category: { $in: categories }, subCategory: from },
    set: { subCategory: to },
  })),
  {
    collection: "products",
    label: `products category ${OLD_INVITATION} → ${NEW_INVITATION}`,
    filter: { category: OLD_INVITATION },
    set: { category: NEW_INVITATION },
  },
  {
    collection: "orders",
    label: `orders product.category ${OLD_INVITATION} → ${NEW_INVITATION}`,
    filter: { "product.category": OLD_INVITATION },
    set: { "product.category": NEW_INVITATION },
  },
];

// 이 스크립트가 고칠 수 없어 직접 확인해야 하는 문서다. 소프트 삭제한 상품도 포함한다.
// 저장하기 전에도 미리 볼 수 있도록 곧 바뀔 옛 값은 제외하고, 저장한 뒤에는 옛 값도 남은 것으로 본다.
const buildLeftovers = (willChange) => [
  {
    collection: "products",
    label: "옛 값 또는 알 수 없는 값",
    filter: {
      $nor: [
        ...PRODUCT_CATEGORIES.map((category) => ({
          category,
          subCategory: { $in: SUB_CATEGORY_MAP[category] },
        })),
        ...(willChange
          ? [
              ...SUB_CATEGORY_RENAMES.map(({ categories, from }) => ({
                category: { $in: categories },
                subCategory: from,
              })),
              {
                category: OLD_INVITATION,
                subCategory: { $in: SUB_CATEGORY_MAP[NEW_INVITATION] },
              },
            ]
          : []),
      ],
    },
    describe: (document) => `${document.category}/${document.subCategory}`,
  },
  {
    collection: "orders",
    label: "옛 값, 알 수 없는 값 또는 값 없음",
    filter: {
      "product.category": {
        $nin: willChange
          ? [...PRODUCT_CATEGORIES, OLD_INVITATION]
          : PRODUCT_CATEGORIES,
      },
    },
    describe: (document) => document.product?.category ?? "카테고리 없음",
  },
];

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

  for (const { collection, label, filter, set } of CHANGES) {
    const documents = db.collection(collection);
    const count = shouldWrite
      ? (await documents.updateMany(filter, { $set: set })).modifiedCount
      : await documents.countDocuments(filter);
    console.log(`${label}: ${count}건`);
  }

  for (const { collection, label, filter, describe } of buildLeftovers(
    !shouldWrite,
  )) {
    const documents = await db.collection(collection).find(filter).toArray();
    console.log(`${collection} 직접 확인(${label}): ${documents.length}건`);
    for (const document of documents) {
      console.log(`  ${document._id} ${describe(document)}`);
    }
    if (documents.length > 0) process.exitCode = 1;
  }
} finally {
  await mongoose.disconnect();
}
