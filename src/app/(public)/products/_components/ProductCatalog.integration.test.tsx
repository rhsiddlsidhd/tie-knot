import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mswServer } from "@test/support/fake-servers/msw-server";
import type { Product, PublicProductListPage } from "@/domain/product";

vi.mock("next/navigation", async () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: (await import("@test/support/setup/use-url-search-params"))
    .useUrlSearchParams,
}));

import { ProductCatalog } from "./ProductCatalog";

const buildProduct = (id: string): Product =>
  ({
    id,
    title: `상품 ${id}`,
    thumbnail: "https://example.com/thumb.jpg",
    price: 10000,
    category: "favor",
    subCategory: "candle",
    isFeatured: false,
    discount: { discountType: "rate", value: 0 },
    likesCount: 0,
  }) as Product;

const buildPage = (
  ids: string[],
  nextCursor: string | null = null,
): PublicProductListPage => ({ items: ids.map(buildProduct), nextCursor });

const recordRequests = (
  respond: (params: URLSearchParams) => PublicProductListPage | null,
) => {
  const requests: string[] = [];
  mswServer.use(
    http.get("http://localhost/api/products", ({ request }) => {
      const url = new URL(request.url);
      requests.push(decodeURIComponent(url.search));
      const data = respond(url.searchParams);
      return data
        ? HttpResponse.json({ success: true, data })
        : HttpResponse.json(
            { success: false, error: { status: 500, message: "서버 원문" } },
            { status: 500 },
          );
    }),
  );
  return requests;
};

// 목록 끝이 화면에 들어온 것을 재현한다.
let reachListEnd = () => {};

const openUrl = (url: string) => window.history.replaceState(null, "", url);
const shownIds = () =>
  screen.queryAllByText(/^상품 \w+$/).map((element) => element.textContent);

describe("ProductCatalog", () => {
  beforeEach(() => {
    openUrl("/products");
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(
          private callback: (entries: { isIntersecting: boolean }[]) => void,
        ) {}
        // next/link도 관찰하므로 목록 끝만 구분한다.
        observe(element: HTMLElement) {
          if (element.dataset.testid !== "load-more-sentinel") return;
          reachListEnd = () =>
            act(() => this.callback([{ isIntersecting: true }]));
        }
        unobserve() {}
        disconnect() {
          reachListEnd = () => {};
        }
      },
    );
  });

  it("조건이 없으면 서버가 준 첫 페이지를 보여주고 요청하지 않는다", async () => {
    const requests = recordRequests(() => buildPage(["x"]));
    render(<ProductCatalog firstPage={buildPage(["a", "b"])} />);

    expect(shownIds()).toEqual(["상품 a", "상품 b"]);
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(requests).toEqual([]);
  });

  it("서버가 그린 HTML에 첫 페이지의 상품이 있다", () => {
    const html = renderToString(
      <ProductCatalog firstPage={buildPage(["a"])} />,
    );

    expect(html).toContain("상품 a");
  });

  it("조건이 있는 주소를 서버가 그리면 조건 없는 첫 페이지를 넣지 않는다", () => {
    openUrl("/products?sort=POPULAR");

    const html = renderToString(
      <ProductCatalog firstPage={buildPage(["a"])} />,
    );

    expect(html).toContain("불러오는 중");
    expect(html).not.toContain("상품 a");
  });

  it("조건이 있는 주소로 열면 기본 상품 없이 바로 그 조건으로 조회한다", async () => {
    openUrl("/products/favor?subCategory=candle&q=캔들&price=UNDER-10k");
    const requests = recordRequests(() => buildPage(["found"]));
    render(
      <ProductCatalog
        firstPage={buildPage(["a"])}
        category="favor"
        initialSubCategory="candle"
      />,
    );

    expect(shownIds()).toEqual([]);
    expect(await screen.findByText("상품 found")).toBeInTheDocument();
    expect(requests).toEqual([
      "?category=favor&subCategory=candle&q=캔들&price=UNDER-10k",
    ]);
    expect(screen.getByRole("searchbox", { name: "상품 검색" })).toHaveValue(
      "캔들",
    );
  });

  it("다음 페이지에도 같은 조건을 보내고 조건이 바뀌면 커서 없이 처음부터 조회한다", async () => {
    openUrl("/products?sort=POPULAR");
    const requests = recordRequests((params) =>
      params.get("sort") === "LATEST"
        ? buildPage(["latest"])
        : params.get("cursor")
          ? buildPage(["p2"])
          : buildPage(["p1"], "next"),
    );
    render(<ProductCatalog firstPage={buildPage(["a"])} />);
    await screen.findByText("상품 p1");

    await waitFor(() => {
      reachListEnd();
      expect(shownIds()).toEqual(["상품 p1", "상품 p2"]);
    });
    act(() => openUrl("/products?sort=LATEST"));

    expect(await screen.findByText("상품 latest")).toBeInTheDocument();
    expect(shownIds()).toEqual(["상품 latest"]);
    expect(requests).toEqual([
      "?sort=POPULAR",
      "?cursor=next&sort=POPULAR",
      "?sort=LATEST",
    ]);
  });

  it("조건을 모두 지우면 서버가 준 첫 페이지를 요청 없이 보여준다", async () => {
    openUrl("/products?sort=POPULAR");
    const requests = recordRequests(() => buildPage(["popular"]));
    render(<ProductCatalog firstPage={buildPage(["a"])} />);
    await screen.findByText("상품 popular");

    act(() => openUrl("/products"));

    expect(shownIds()).toEqual(["상품 a"]);
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(requests).toEqual(["?sort=POPULAR"]);
  });

  it("더 불러오거나 다시 시도할 때 서버가 준 첫 페이지를 다시 요청하지 않는다", async () => {
    openUrl("/products/favor?subCategory=candle");
    let isBroken = true;
    const requests = recordRequests((params) =>
      params.get("cursor") && !isBroken ? buildPage(["b"]) : null,
    );
    render(
      <ProductCatalog
        firstPage={buildPage(["a"], "n")}
        category="favor"
        initialSubCategory="candle"
      />,
    );
    await waitFor(() => {
      reachListEnd();
      expect(
        screen.getByRole("button", { name: "다시 시도" }),
      ).toBeInTheDocument();
    });
    isBroken = false;
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));

    await waitFor(() => expect(shownIds()).toEqual(["상품 a", "상품 b"]));
    const nextPage = "?category=favor&subCategory=candle&cursor=n";
    expect(requests).toEqual([nextPage, nextPage]);
  });

  it("탭으로 돌아와도 첫 페이지를 다시 요청하지 않고 오류를 보여주지 않는다", async () => {
    const requests = recordRequests(() => null);
    // SWR은 화면을 연 뒤 5초 동안 포커스를 무시한다.
    const now = Date.now();
    render(<ProductCatalog firstPage={buildPage(["a"], "n")} />);
    const clock = vi.spyOn(Date, "now").mockReturnValue(now + 60_000);

    act(() => void window.dispatchEvent(new Event("focus")));
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    clock.mockRestore();

    expect(requests).toEqual([]);
    expect(shownIds()).toEqual(["상품 a"]);
    expect(
      screen.queryByRole("button", { name: "다시 시도" }),
    ).not.toBeInTheDocument();
  });

  it("앞 조건의 응답이 늦게 와도 나중에 고른 조건의 결과를 유지한다", async () => {
    let respondSlowly = () => {};
    const slowResponse = new Promise<void>((resolve) => {
      respondSlowly = resolve;
    });
    mswServer.use(
      http.get("http://localhost/api/products", async ({ request }) => {
        const isSlow =
          new URL(request.url).searchParams.get("sort") === "POPULAR";
        if (isSlow) await slowResponse;
        return HttpResponse.json({
          success: true,
          data: buildPage([isSlow ? "slow" : "fast"]),
        });
      }),
    );
    openUrl("/products?sort=POPULAR");
    render(<ProductCatalog firstPage={buildPage(["a"])} />);
    act(() => openUrl("/products?sort=LATEST"));
    await screen.findByText("상품 fast");

    respondSlowly();
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(shownIds()).toEqual(["상품 fast"]);
    // 늦은 응답이 도착하기 전에 위 검증이 끝난 것이 아닌지 확인한다.
    act(() => openUrl("/products?sort=POPULAR"));
    expect(shownIds()).toEqual(["상품 slow"]);
  });

  it("두 페이지에 겹친 상품은 한 번만 보여준다", async () => {
    recordRequests((params) =>
      params.get("cursor") ? buildPage(["b", "c"]) : buildPage(["a", "b"], "n"),
    );
    render(<ProductCatalog firstPage={buildPage(["a", "b"], "n")} />);

    await waitFor(() => {
      reachListEnd();
      expect(shownIds()).toEqual(["상품 a", "상품 b", "상품 c"]);
    });
  });

  it("더 불러온 뒤 화면을 다시 열면 이전 목록 대신 서버가 준 새 첫 페이지를 보여준다", async () => {
    recordRequests((params) =>
      params.get("cursor") ? buildPage(["c"]) : buildPage(["a"], "n"),
    );
    const { unmount } = render(
      <ProductCatalog firstPage={buildPage(["a"], "n")} />,
    );
    await waitFor(() => {
      reachListEnd();
      expect(shownIds()).toEqual(["상품 a", "상품 c"]);
    });
    unmount();

    render(<ProductCatalog firstPage={buildPage(["new", "a"], "n2")} />);

    expect(shownIds()).toEqual(["상품 new", "상품 a"]);
  });

  it("조회에 실패하면 안내를 보여주고 다시 시도하면 목록을 보여준다", async () => {
    openUrl("/products?q=캔들");
    let isBroken = true;
    recordRequests(() => (isBroken ? null : buildPage(["found"])));
    render(<ProductCatalog firstPage={buildPage(["a"])} />);

    const retry = await screen.findByRole("button", { name: "다시 시도" });
    expect(
      screen.getByText("상품을 불러오지 못했어요. 잠시 후 다시 시도해주세요."),
    ).toBeInTheDocument();
    expect(screen.queryByText("서버 원문")).not.toBeInTheDocument();
    isBroken = false;
    await userEvent.click(retry);

    expect(await screen.findByText("상품 found")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "다시 시도" }),
    ).not.toBeInTheDocument();
  });

  it("다음 페이지 조회에 실패해도 앞의 상품을 남기고 다시 시도할 수 있다", async () => {
    let isBroken = true;
    recordRequests((params) => {
      if (!params.get("cursor")) return buildPage(["a"], "n");
      return isBroken ? null : buildPage(["b"]);
    });
    render(<ProductCatalog firstPage={buildPage(["a"], "n")} />);
    await waitFor(() => {
      reachListEnd();
      expect(
        screen.getByRole("button", { name: "다시 시도" }),
      ).toBeInTheDocument();
    });
    expect(shownIds()).toEqual(["상품 a"]);
    isBroken = false;
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));

    await waitFor(() => expect(shownIds()).toEqual(["상품 a", "상품 b"]));
  });

  it("조건에 맞는 상품이 없으면 초기화 버튼을, 소분류에 상품이 없으면 전체 보기 링크를 보여준다", async () => {
    openUrl("/products/favor?subCategory=candle&q=없는상품");
    recordRequests(() => buildPage([]));
    render(
      <ProductCatalog
        firstPage={buildPage([])}
        category="favor"
        availableSubCategories={["soap"]}
        initialSubCategory="candle"
      />,
    );

    expect(
      await screen.findByText("조건에 맞는 상품이 없어요"),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "필터 초기화" }));

    expect(
      await screen.findByText("캔들 상품이 아직 없어요"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "답례품 전체 보기" }),
    ).toHaveAttribute("href", "/products/favor");
    expect(screen.getByRole("searchbox", { name: "상품 검색" })).toHaveValue(
      "",
    );
    expect(window.location.search).toBe("?subCategory=candle");
  });

  it("상품이 없는 소분류에서 정렬만 바꾸면 필터 초기화 대신 소분류 안내를 보여준다", async () => {
    openUrl("/products/favor?subCategory=soap&sort=POPULAR");
    const requests = recordRequests(() => buildPage([]));
    render(
      <ProductCatalog
        firstPage={buildPage([])}
        category="favor"
        availableSubCategories={["candle"]}
        initialSubCategory="soap"
      />,
    );
    await waitFor(() =>
      expect(screen.queryByRole("status")).not.toBeInTheDocument(),
    );
    expect(requests).toEqual(["?category=favor&subCategory=soap&sort=POPULAR"]);

    expect(screen.getByText("비누 상품이 아직 없어요")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "필터 초기화" }),
    ).not.toBeInTheDocument();
  });
});
