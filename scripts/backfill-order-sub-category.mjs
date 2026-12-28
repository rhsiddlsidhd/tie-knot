// product.subCategory가 없는 기존 주문에 값을 채운다. 이 값으로 결제 후 입력 폼과 주문 상태
// 이름을 정하는 코드를 운영에 배포하기 전과 후에 한 번씩 실행한다.
//
//   확인만: node --env-file=.env.local scripts/backfill-order-sub-category.mjs
//   저장:   node --env-file=.env.local scripts/backfill-order-sub-category.mjs --write
//
// 디지털 주문은 모바일 청첩장으로 채우고, 실물 주문은 소프트 삭제한 상품까지 조회해 채운다.
// 정할 수 없는 주문은 채우지 않고 주문 ID와 이유를 출력한 뒤 종료 코드 1로 끝난다.
// 이미 값이 있는 주문은 건드리지 않으므로 여러 번 실행해도 결과가 같다. updatedAt은 바꾸지 않는다.
import { createJiti } from "jiti";
import mongoose from "mongoose";

// 허용 값은 앱이 쓰는 카테고리 트리에서 읽는다.
const load = createJiti(import.meta.url);
const { MOBILE_WEDDING_INVITATION_SUB_CATEGORY, SUB_CATEGORY_MAP } =
  await load.import("../src/domain/product-category.ts");

// null로 조회하면 필드가 없는 주문과 값이 null인 주문을 모두 찾는다.
const MISSING_SUB_CATEGORY = { "product.subCategory": null };

const shouldWrite = process.argv.includes("--write");
const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error("MONGODB_URI가 없습니다.");
  process.exit(1);
}

// 채울 값을 정할 수 없으면 그 이유를 돌려준다.
const resolveFromProduct = (order, product) => {
  const { productType, productId, category } = order.product ?? {};
  if (productType !== "physical") {
    return { reason: `상품 종류를 알 수 없음: ${productType ?? "값 없음"}` };
  }
  if (!product) return { reason: `상품 없음: ${productId}` };
  if (!SUB_CATEGORY_MAP[category]?.includes(product.subCategory)) {
    return {
      reason: `상품 ${productId}의 서브카테고리 ${product.subCategory ?? "값 없음"}이(가) 주문의 카테고리 ${category ?? "값 없음"}에 없음`,
    };
  }
  return { subCategory: product.subCategory };
};

await mongoose.connect(uri);
try {
  const { db } = mongoose.connection;
  console.log(
    `DB: ${db.databaseName} / ${shouldWrite ? "저장" : "확인만(저장하지 않음)"}`,
  );

  const orders = db.collection("orders");
  const fillSubCategory = async (filter, subCategory) => {
    const missing = { ...filter, ...MISSING_SUB_CATEGORY };
    return shouldWrite
      ? (
          await orders.updateMany(missing, {
            $set: { "product.subCategory": subCategory },
          })
        ).modifiedCount
      : orders.countDocuments(missing);
  };

  const digitalCount = await fillSubCategory(
    { "product.productType": "digital" },
    MOBILE_WEDDING_INVITATION_SUB_CATEGORY,
  );
  console.log(
    `orders digital → ${MOBILE_WEDDING_INVITATION_SUB_CATEGORY}: ${digitalCount}건`,
  );

  // 구매자 정보는 읽지 않는다.
  const otherOrders = await orders
    .find(
      { ...MISSING_SUB_CATEGORY, "product.productType": { $ne: "digital" } },
      {
        projection: {
          "product.productId": 1,
          "product.productType": 1,
          "product.category": 1,
        },
      },
    )
    .toArray();
  const products = await db
    .collection("products")
    .find(
      { _id: { $in: otherOrders.map((order) => order.product?.productId) } },
      { projection: { subCategory: 1 } },
    )
    .toArray();
  const productsById = new Map(
    products.map((product) => [String(product._id), product]),
  );

  const orderIdsBySubCategory = new Map();
  const undecided = [];
  for (const order of otherOrders) {
    const { subCategory, reason } = resolveFromProduct(
      order,
      productsById.get(String(order.product?.productId)),
    );
    if (reason) {
      undecided.push(`${order._id} ${reason}`);
      continue;
    }
    const orderIds = orderIdsBySubCategory.get(subCategory) ?? [];
    orderIdsBySubCategory.set(subCategory, [...orderIds, order._id]);
  }

  for (const [subCategory, orderIds] of orderIdsBySubCategory) {
    const count = await fillSubCategory(
      { _id: { $in: orderIds } },
      subCategory,
    );
    console.log(`orders physical → ${subCategory}: ${count}건`);
  }

  console.log(`orders 직접 확인: ${undecided.length}건`);
  for (const line of undecided) console.log(`  ${line}`);
  if (undecided.length > 0) process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
