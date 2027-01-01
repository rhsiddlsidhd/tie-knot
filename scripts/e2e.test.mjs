import assert from "node:assert/strict";
import { test } from "node:test";
import mongoose from "mongoose";
import { seedDatabase } from "../test/support/e2e/database.mjs";
import { createPortOneServer } from "../test/support/fake-servers/create-port-one-server.mjs";

function captureInserts(t) {
  const inserted = {
    users: [],
    products: [],
    orders: [],
    mobileinvitations: [],
    reviews: [],
  };
  for (const [name, documents] of Object.entries(inserted)) {
    t.mock.method(
      mongoose.connection.collection(name),
      "insertOne",
      async (document) => {
        documents.push(document);
        return { acknowledged: true, insertedId: document._id };
      },
    );
  }
  return inserted;
}

test("초기 사용자는 탈퇴하지 않은 관리자와 구매자다", async (t) => {
  const { users } = captureInserts(t);
  await seedDatabase();
  assert.deepEqual(users.map((user) => user.role).sort(), ["ADMIN", "USER"]);
  for (const user of users) {
    assert.equal(user.deletedAt, null);
    assert.ok(!("isDelete" in user));
  }
});

test("결제 상품은 청첩장으로 저장되고 상품 모델의 기본값을 갖는다", async (t) => {
  const { products } = captureInserts(t);
  await seedDatabase();
  const checkout = products.find(
    (product) => product.category === "invitation",
  );
  assert.equal(checkout.subCategory, "mobile-wedding-invitation");
  assert.equal(checkout.theme, "default");
  assert.equal(products.length, 12);
  for (const product of products) assert.equal(product.likesCount, 0);
});

test("초기 주문은 구매자가 결제를 마친 모바일 청첩장 주문이다", async (t) => {
  const { users, orders } = captureInserts(t);
  await seedDatabase();
  const buyer = users.find((user) => user.role === "USER");
  assert.equal(orders.length, 1);
  const [order] = orders;
  assert.equal(String(order.userId), String(buyer._id));
  assert.equal(order.orderStatus, "CONFIRMED");
  assert.equal(order.product.subCategory, "mobile-wedding-invitation");
});

test("초기 청첩장은 구매자의 청첩장 주문을 가리키는 초안이다", async (t) => {
  const { users, orders, mobileinvitations } = captureInserts(t);
  await seedDatabase();
  const buyer = users.find((user) => user.role === "USER");
  assert.equal(mobileinvitations.length, 1);
  const [invitation] = mobileinvitations;
  assert.equal(invitation.status, "draft");
  assert.equal(String(invitation.userId), String(buyer._id));
  assert.equal(String(invitation.orderId), String(orders[0]._id));
});

test("저장한 상품의 리뷰 두 건은 최신순과 평점 높은순의 순서가 다르다", async (t) => {
  const { users, products, reviews } = captureInserts(t);
  await seedDatabase();
  const buyer = users.find((user) => user.role === "USER");
  const product = products.find(
    (product) => String(product._id) === "64b000000000000000000002",
  );
  assert.equal(reviews.length, 2);
  for (const review of reviews) {
    assert.equal(String(review.productId), String(product._id));
    assert.equal(String(review.userId), String(buyer._id));
  }
  const contentsBy = (key) =>
    reviews.toSorted((a, b) => b[key] - a[key]).map((review) => review.content);
  assert.deepEqual(contentsBy("createdAt"), ["E2E 리뷰 최신", "E2E 리뷰 만점"]);
  assert.deepEqual(contentsBy("rating"), ["E2E 리뷰 만점", "E2E 리뷰 최신"]);
  assert.equal(product.ratingCount, 2);
  assert.equal(product.ratingAverage, 3.5);
});

test("모델 검증이 실패하면 잘못된 상품을 저장하지 않는다", async (t) => {
  const Product = mongoose.model("Product");
  t.mock.method(Product.prototype, "validate", async () => {
    throw new Error("검증 실패");
  });
  const inserted = captureInserts(t);
  await assert.rejects(seedDatabase(), /검증 실패/);
  assert.deepEqual(Object.values(inserted).flat(), []);
});

test("결제한 주문만 PAID로 조회되고 초기화하면 다시 READY가 된다", async () => {
  const order = {
    finalPrice: 12000,
    product: { title: "초대장", productId: "1" },
  };
  const { server, reset } = createPortOneServer(async (id) =>
    id === "missing" ? null : order,
  );
  function request(method, id) {
    return new Promise((resolve) => {
      server.emit(
        "request",
        { method, url: `/payments/${id}` },
        {
          writeHead(status) {
            this.status = status;
            return this;
          },
          end(body) {
            resolve({ status: this.status, payment: body && JSON.parse(body) });
          },
        },
      );
    });
  }
  assert.equal((await request("GET", "missing")).status, 404);
  assert.equal((await request("GET", "a")).payment.status, "READY");
  assert.equal((await request("POST", "a")).status, 204);
  const { payment } = await request("GET", "a");
  assert.equal(payment.status, "PAID");
  assert.equal(payment.amount.paid, 12000);
  assert.equal((await request("GET", "b")).payment.status, "READY");
  reset();
  assert.equal((await request("GET", "a")).payment.status, "READY");
});
