import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";
import { mswServer } from "@test/support/fake-servers/msw-server";
import { TestSWR } from "@test/support/setup/test-swr";
import { useFetchMobileInvitation } from "./useFetchMobileInvitation";

it("주문 ID가 없으면 조회를 보류하고 해당 주문에 초대장이 없으면 null을 반환한다", async () => {
  mswServer.use(
    http.get("http://localhost/api/mobile-invitations/order-1", () =>
      HttpResponse.json({ success: true, data: null }),
    ),
  );
  const { result, rerender } = renderHook(
    (orderId: string) => useFetchMobileInvitation(orderId),
    { initialProps: "", wrapper: TestSWR },
  );
  expect(result.current.isLoading).toBe(false);
  expect(result.current.data).toBeUndefined();
  rerender("order-1");
  await waitFor(() => expect(result.current.data).toBeNull());
});
