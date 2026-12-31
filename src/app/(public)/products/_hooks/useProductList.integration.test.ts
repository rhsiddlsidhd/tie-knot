import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";
import { mswServer } from "@test/support/fake-servers/msw-server";
import type { Product, PublicProductListPage } from "@/domain/product";

import { useProductList } from "./useProductList";

const buildPage = (
  ids: string[],
  nextCursor: string | null,
): PublicProductListPage => ({
  items: ids.map((id) => ({ id }) as Product),
  nextCursor,
});

it("실패한 다음 페이지만 다시 조회해 앞의 상품 뒤에 붙인다", async () => {
  const requestedCursors: (string | null)[] = [];
  let isBroken = true;
  mswServer.use(
    http.get("http://localhost/api/products", ({ request }) => {
      const cursor = new URL(request.url).searchParams.get("cursor");
      requestedCursors.push(cursor);
      if (cursor && isBroken) {
        return HttpResponse.json(
          { success: false, error: { status: 500, message: "실패" } },
          { status: 500 },
        );
      }
      return HttpResponse.json({
        success: true,
        data: cursor ? buildPage(["b"], null) : buildPage(["a"], "next"),
      });
    }),
  );
  const { result } = renderHook(() =>
    useProductList(
      { category: "favor" },
      { q: "", sort: "LATEST", price: "ALL" },
    ),
  );
  await waitFor(() => expect(result.current.hasMore).toBe(true));

  act(() => result.current.loadMore());
  await waitFor(() => expect(result.current.hasError).toBe(true));
  expect(result.current.products.map(({ id }) => id)).toEqual(["a"]);

  isBroken = false;
  act(() => result.current.retry());
  await waitFor(() =>
    expect(result.current.products.map(({ id }) => id)).toEqual(["a", "b"]),
  );
  expect(result.current).toMatchObject({ hasError: false, hasMore: false });
  expect(requestedCursors).toEqual([null, "next", "next"]);
});

it("query가 null이면 요청하지 않는다", async () => {
  let requestCount = 0;
  mswServer.use(
    http.get("http://localhost/api/products", () => {
      requestCount += 1;
      return HttpResponse.json({
        success: true,
        data: buildPage(["a"], null),
      });
    }),
  );
  const { result } = renderHook(() =>
    useProductList({ category: "ceremony" }, null),
  );

  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

  expect(requestCount).toBe(0);
  expect(result.current).toMatchObject({
    products: [],
    hasMore: false,
    isLoading: false,
    hasError: false,
  });
});
