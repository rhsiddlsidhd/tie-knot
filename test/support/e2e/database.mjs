import { resolve } from "node:path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { createJiti } from "jiti";
import {
  admin,
  buyer,
  buyerPasswordResetTokenId,
  checkoutProductId,
} from "./environment.mjs";

// Next.js 밖에서 TypeScript 모델을 읽을 때도 앱 별칭과 Vitest의 server-only 대체 모듈을 사용한다.
const load = createJiti(import.meta.url, {
  alias: {
    "@": resolve(import.meta.dirname, "../../../src"),
    "server-only": resolve(import.meta.dirname, "../setup/server-only.ts"),
  },
});
const { UserModel } = load("@/server/db/user");
const { ProductModel } = load("@/server/db/product");
const { OrderModel } = load("@/server/db/order");
const { MobileInvitationModel } = load("@/server/db/mobile-invitation");
const { ReviewModel } = load("@/server/db/review");

// 매 초기화마다 비밀번호를 다시 해싱하지 않는다.
const adminPasswordHash = await bcrypt.hash(admin.password, 12);
const buyerPasswordHash = await bcrypt.hash(buyer.password, 12);
const timestamp = new Date("2026-01-01T00:00:00Z");
// 기존 상품이 최신순 목록의 첫 페이지에 남도록 더 이르게 둔다.
const listProductTimestamp = new Date("2025-12-01T00:00:00Z");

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
      passwordResetTokenId: buyerPasswordResetTokenId,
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
      images: [
        "https://res.cloudinary.com/e2e/image/upload/existing-detail.png",
      ],
      ratingAverage: 3.5,
      ratingCount: 2,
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
    }),
    // 관리자 목록이 두 페이지가 되게 한다. 비활성 상품이라 공개 화면에는 나오지 않는다.
    ...Array.from({ length: 10 }, (_, index) => {
      const number = String(index + 1).padStart(2, "0");
      return new ProductModel({
        createdAt: listProductTimestamp,
        updatedAt: listProductTimestamp,
        _id: `64b0000000000000000001${number}`,
        authorId: users[0].id,
        title: `E2E 목록 상품 ${number}`,
        description: "관리자 목록의 페이지 이동을 검증하는 상품입니다.",
        thumbnail: "https://res.cloudinary.com/e2e/image/upload/list.png",
        price: 10000,
        productType: "physical",
        category: "favor",
        subCategory: "candle",
        status: "inactive",
      });
    }),
  ];
  const invitationOrder = new OrderModel({
    ...timestamps,
    _id: "64c000000000000000000001",
    merchantUid: "ORDER-E2E-INVITATION",
    userId: users[1].id,
    buyerName: "E2E 구매자",
    buyerEmail: buyer.email,
    buyerPhone: "01012345679",
    product: {
      productId: checkoutProductId,
      title: "E2E 청첩장 주문",
      thumbnail: "https://res.cloudinary.com/e2e/image/upload/checkout.png",
      productType: "digital",
      category: "invitation",
      subCategory: "mobile-wedding-invitation",
      pricing: { originalPrice: 12000, discountedPrice: 12000 },
      quantity: 1,
    },
    finalPrice: 12000,
    payMethod: "CARD",
    orderStatus: "CONFIRMED",
    confirmedAt: timestamp,
  });
  const invitation = new MobileInvitationModel({
    ...timestamps,
    _id: "64d000000000000000000001",
    publicKey: "e2e-saved-invitation",
    userId: users[1].id,
    orderId: invitationOrder.id,
    productId: checkoutProductId,
    status: "draft",
    groom: { name: "김철수", phone: "010-1111-2222" },
    bride: { name: "이영희", phone: "010-3333-4444" },
    weddingDate: new Date("2027-05-01T14:30:00+09:00"),
    venue: "E2E 웨딩홀",
    address: "서울시 중구 세종대로 110",
    addressDetail: "3층",
    thumbnailImages: [1, 2, 3].map(
      (number) =>
        `https://res.cloudinary.com/e2e/image/upload/invitation-${number}.png`,
    ),
  });
  // 최신순과 평점 높은순의 순서가 서로 반대가 되게 한다.
  const reviews = [
    ["64e000000000000000000001", "E2E 리뷰 만점", 5, listProductTimestamp],
    ["64e000000000000000000002", "E2E 리뷰 최신", 2, timestamp],
  ].map(
    ([id, content, rating, writtenAt]) =>
      new ReviewModel({
        createdAt: writtenAt,
        updatedAt: writtenAt,
        _id: id,
        productId: products[0]._id,
        userId: users[1]._id,
        // 주문 하나에 리뷰 하나만 허용하는 인덱스가 있어 리뷰마다 다르게 둔다.
        orderId: id.replace("64e", "64f"),
        authorName: "E*****자",
        rating,
        content,
      }),
  );
  // 한 문서라도 검증에 실패하면 아무것도 저장하지 않는다.
  await Promise.all(
    [...users, ...products, invitationOrder, invitation, ...reviews].map(
      (document) => document.validate(),
    ),
  );
  for (const user of users)
    await UserModel.collection.insertOne(user.toObject());
  for (const product of products)
    await ProductModel.collection.insertOne(product.toObject());
  await OrderModel.collection.insertOne(invitationOrder.toObject());
  await MobileInvitationModel.collection.insertOne(invitation.toObject());
  for (const review of reviews)
    await ReviewModel.collection.insertOne(review.toObject());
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
