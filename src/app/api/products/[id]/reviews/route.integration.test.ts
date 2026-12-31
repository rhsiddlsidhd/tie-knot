// @vitest-environment node
import { afterAll, assert, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { NextRequest } from "next/server";
import { dbConnect } from "@/server/db/connect";
import { ProductModel } from "@/server/db/product";
import { ReviewModel } from "@/server/db/review";
import { UserModel } from "@/server/db/user";
import { buildUserDocumentInput } from "@test/support/factories/user";
import { buildProductInput } from "@test/support/factories/build-product-input";
import { clearCollections } from "@test/support/setup/clear-collections";
import {
  insertProduct,
  softDeleteProduct,
} from "@test/support/setup/seed-product";
import { signIn } from "@test/support/setup/sign-in";
import { GET } from "./route";

vi.mock("@/server/data/cookie", () => ({ getCookie: vi.fn() }));

let productId: string;

const requestReviews = async (query = "", id = productId) => {
  const res = await GET(
    new NextRequest(`http://localhost/api/products/${id}/reviews${query}`),
    { params: Promise.resolve({ id }) },
  );
  return { status: res.status, body: await res.json() };
};

describe("GET /api/products/[id]/reviews", () => {
  let authorId: string;

  beforeEach(async () => {
    await dbConnect();
    await clearCollections();
    const author = await UserModel.create(
      buildUserDocumentInput({ name: "김민준" }),
    );
    authorId = author._id.toString();
    await insertProduct(buildProductInput({ title: "리뷰 대상 상품" }));
    const product = await ProductModel.findOne({ title: "리뷰 대상 상품" })
      .lean()
      .orFail();
    productId = product._id.toString();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  const insertReview = (content: string, rating: number) =>
    ReviewModel.create({
      productId,
      userId: authorId,
      orderId: new mongoose.Types.ObjectId(),
      rating,
      content,
      images: [],
    });

  it("이름을 가리고 작성자와 문서의 식별자를 내보내지 않는다", async () => {
    await insertReview("좋아요", 5);
    // 작성자로 로그인해도 응답이 같아야 한다.
    await signIn({ userId: authorId });

    const { status, body } = await requestReviews();

    expect(status).toBe(200);
    expect(body.data.items).toMatchObject([
      { content: "좋아요", authorName: "김*준" },
    ]);
    expect(body.data.items[0]).not.toHaveProperty("_id");
    expect(body.data.items[0]).not.toHaveProperty("isOwner");
    expect(JSON.stringify(body)).not.toContain(authorId);
    expect(JSON.stringify(body)).not.toContain("김민준");
  });

  it("평점순에서 커서로 다음 페이지를 이어 읽는다", async () => {
    // 한 페이지가 10개라 12개를 넣는다.
    for (let i = 0; i < 12; i += 1) {
      await insertReview(`리뷰${i}`, i < 2 ? 1 : 5);
    }

    const first = await requestReviews("?sort=RATING_LOW");
    assert.isString(first.body.data.nextCursor);
    const second = await requestReviews(
      `?sort=RATING_LOW&cursor=${first.body.data.nextCursor}`,
    );

    const reviews: { id: string; rating: number }[] = [
      ...first.body.data.items,
      ...second.body.data.items,
    ];
    expect(first.body.data.items).toHaveLength(10);
    expect(second.body.data.nextCursor).toBeNull();
    expect(new Set(reviews.map(({ id }) => id)).size).toBe(12);
    expect(reviews.map(({ rating }) => rating)).toEqual([
      1, 1, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5,
    ]);
  });

  it("삭제한 상품이면 리뷰가 있어도 404를 리턴한다", async () => {
    await insertReview("좋아요", 5);
    await softDeleteProduct(productId);

    const { status, body } = await requestReviews();

    expect(status).toBe(404);
    expect(body.data).toBeUndefined();
  });

  it.each(["64b0000000000000000000ff", "not-an-id"])(
    "없는 상품(%s)이면 404를 리턴한다",
    async (id) => {
      expect((await requestReviews("", id)).status).toBe(404);
    },
  );

  it("읽을 수 없는 커서면 400을 리턴한다", async () => {
    expect((await requestReviews("?cursor=broken")).status).toBe(400);
  });

  it("평점이 없는 최신순 커서를 평점순에 쓰면 400을 리턴한다", async () => {
    for (let i = 0; i < 11; i += 1) await insertReview(`리뷰${i}`, 5);
    const latest = await requestReviews();
    assert.isString(latest.body.data.nextCursor);

    const { status } = await requestReviews(
      `?sort=RATING_LOW&cursor=${latest.body.data.nextCursor}`,
    );

    expect(status).toBe(400);
  });
});
