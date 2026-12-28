import { resolve } from "node:path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { createJiti } from "jiti";
import { admin, buyer, checkoutProductId } from "./environment.mjs";

// Next.js 밖에서 TypeScript 모델을 읽을 때도 앱 별칭과 Vitest의 server-only 대체 모듈을 사용한다.
const load = createJiti(import.meta.url, {
  alias: {
    "@": resolve(import.meta.dirname, "../../../src"),
    "server-only": resolve(import.meta.dirname, "../setup/server-only.ts"),
  },
});
const { UserModel } = load("@/server/db/user");
const { ProductModel } = load("@/server/db/product");

// 매 초기화마다 비밀번호를 다시 해싱하지 않는다.
const adminPasswordHash = await bcrypt.hash(admin.password, 12);
const buyerPasswordHash = await bcrypt.hash(buyer.password, 12);
const timestamp = new Date("2026-01-01T00:00:00Z");

async function seedDatabase() {
  const timestamps = { createdAt: timestamp, updatedAt: timestamp };
  const users = [
    new UserModel({
      ...timestamps,
      _id: "64a000000000000000000001",
      email: admin.email,
      password: adminPasswordHash,
      name: "E2E 관리자",
      phone: "01012345678",
      role: "ADMIN",
      deletedAt: null,
    }),
    new UserModel({
      ...timestamps,
      _id: "64a000000000000000000002",
      email: buyer.email,
      password: buyerPasswordHash,
      name: "E2E 구매자",
      phone: "01012345679",
      role: "USER",
      deletedAt: null,
    }),
  ];
  const products = [
    new ProductModel({
      ...timestamps,
      _id: "64b000000000000000000002",
      authorId: users[0].id,
      title: "E2E 기존 이미지 상품",
      description: "기존 이미지를 유지하는 수정 흐름 검증 상품입니다.",
      thumbnail:
        "https://res.cloudinary.com/e2e/image/upload/existing-thumbnail.png",
      price: 15000,
      productType: "physical",
      category: "favor",
      subCategory: "candle",
      isPremium: false,
      images: [
        "https://res.cloudinary.com/e2e/image/upload/existing-detail.png",
      ],
    }),
    new ProductModel({
      ...timestamps,
      _id: checkoutProductId,
      authorId: users[0].id,
      title: "E2E 결제 상품",
      description: "주문 생성과 mock 결제 완료 흐름을 검증하는 상품입니다.",
      thumbnail: "https://res.cloudinary.com/e2e/image/upload/checkout.png",
      price: 12000,
      productType: "digital",
      category: "invitation",
      subCategory: "mobile-wedding-invitation",
      isPremium: false,
    }),
  ];
  // 한 문서라도 검증에 실패하면 아무것도 저장하지 않는다.
  await Promise.all(
    [...users, ...products].map((document) => document.validate()),
  );
  for (const user of users)
    await UserModel.collection.insertOne(user.toObject());
  for (const product of products)
    await ProductModel.collection.insertOne(product.toObject());
}

async function resetDatabase() {
  // deleteMany로 비워야 앱이 만든 인덱스가 유지된다.
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
  await seedDatabase();
}

function findOrder(paymentId) {
  return mongoose.connection
    .collection("orders")
    .findOne({ merchantUid: paymentId });
}

export { seedDatabase, resetDatabase, findOrder };
