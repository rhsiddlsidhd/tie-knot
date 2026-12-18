import http from "node:http";

const timestamp = "2026-01-01T00:00:00.000Z";

function createPortOneServer(findOrder) {
  const paidIds = new Set();
  const server = http.createServer(async (request, response) => {
    const match = request.url?.match(/^\/payments\/([^/?]+)(?:\?.*)?$/);
    if (!match || !["GET", "POST"].includes(request.method)) {
      response.writeHead(404).end();
      return;
    }

    const paymentId = decodeURIComponent(match[1]);
    const order = await findOrder(paymentId);
    if (!order) {
      response.writeHead(404, { "content-type": "application/json" });
      response.end(
        JSON.stringify({
          type: "PAYMENT_NOT_FOUND",
          message: "payment not found",
        }),
      );
      return;
    }

    // 테스트가 결제창에서 돌아오는 주문에만 승인을 기록한다.
    if (request.method === "POST") {
      paidIds.add(paymentId);
      response.writeHead(204).end();
      return;
    }
    const isPaid = paidIds.has(paymentId);
    response.writeHead(200, { "content-type": "application/json" });
    response.end(
      JSON.stringify({
        status: isPaid ? "PAID" : "READY",
        id: paymentId,
        transactionId: `transaction-${paymentId}`,
        merchantId: "merchant-e2e",
        storeId: "store-e2e",
        channel: { pgProvider: "E2E" },
        version: "V2",
        requestedAt: timestamp,
        updatedAt: timestamp,
        statusChangedAt: timestamp,
        orderName: `${order.product.title} 모바일 청첩장`,
        amount: {
          total: order.finalPrice,
          paid: isPaid ? order.finalPrice : 0,
          cancelled: 0,
          cancelledTaxFree: 0,
        },
        currency: "KRW",
        customer: {},
        customData: JSON.stringify({
          productId: order.product.productId.toString(),
        }),
        paidAt: isPaid ? timestamp : undefined,
        disputes: [],
      }),
    );
  });
  return { server, reset: () => paidIds.clear() };
}

export { createPortOneServer };
