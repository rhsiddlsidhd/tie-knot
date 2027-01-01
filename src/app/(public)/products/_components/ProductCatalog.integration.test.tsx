import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Suspense } from "react";
import { renderToString } from "react-dom/server";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mswServer } from "@test/support/fake-servers/msw-server";
import type { Product, PublicProductList } from "@/domain/product";

const prerender = vi.hoisted(() => ({ isActive: false }));

vi.mock("next/navigation", async () => {
  const { useUrlSearchParams } =
    await import("@test/support/setup/use-url-search-params");
  return {
    useRouter: () => ({ push: vi.fn() }),
    // 정적 생성 중에는 URL을 읽는 컴포넌트가 가까운 Suspense의 fallback으로 바뀐다.
    useSearchParams: () => {
      if (prerender.isActive) throw new Promise(() => {});
      return useUrlSearchParams();
    },
  };
});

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

const buildList = (
  ids: string[],
  nextCursor: string | null = null,
): PublicProductList => ({ items: ids.map(buildProduct), nextCursor });

const recordRequests = (
  respond: (params: URLSearchParams) => PublicProductList | null,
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

// 정적 HTML을 만들 때의 결과다. 바깥 Suspense는 목록이 스스로 fallback을 그리지
// 못했을 때 예외 대신 빈 화면이 되게 한다.
const prerenderCatalog = (element: React.ReactElement) => {
  prerender.isActive = true;
  const container = document.createElement("div");
  container.innerHTML = renderToString(
    <Suspense fallback={null}>{element}</Suspense>,
  );
  return within(container);
};

describe("ProductCatalog", () => {
  beforeEach(() => {
    prerender.isActive = false;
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
    const requests = recordRequests(() => buildList(["x"]));
    render(<ProductCatalog initialList={buildList(["a", "b"])} />);

    expect(shownIds()).toEqual(["상품 a", "상품 b"]);
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(requests).toEqual([]);
  });

  it("정적 HTML에 주소의 조건과 상관없이 첫 상품의 이름과 상세 링크가 있다", () => {
    openUrl("/products?sort=POPULAR&q=없는상품");

    const view = prerenderCatalog(
      <ProductCatalog initialList={buildList(["a"])} />,
    );

    expect(view.queryByText("상품 a")).not.toBeNull();
    const link = view.queryByRole("link", { name: /상품 a/ });
    expect(link).toHaveAttribute("href", "/products/favor/a");
    expect(link?.closest("[inert]")).toBeNull();
  });

  it("정적 HTML의 소분류 버튼과 검색창은 입력을 받지 않는다", () => {
    const view = prerenderCatalog(
      <ProductCatalog
        initialList={buildList(["a"])}
        category="favor"
        initialSubCategory="candle"
      />,
    );

    const subCategory = view.queryByRole("button", { name: "캔들" });
    expect(subCategory).toHaveAttribute("aria-pressed", "true");
    expect(subCategory?.closest("[inert]")).toBeTruthy();
    expect(
      view.getByRole("searchbox", { name: "상품 검색" }).closest("[inert]"),
    ).not.toBeNull();
  });

  it("분류가 없는 화면의 정적 HTML에서 대분류 링크와 상품 검색 링크는 누를 수 있다", () => {
    const view = prerenderCatalog(
      <ProductCatalog
        initialList={buildList(["a"])}
        availableCategories={["favor"]}
      />,
    );

    for (const [name, href] of [
      ["답례품", "/products/favor"],
      ["상품 검색", "/products/search"],
    ] as const) {
      const link = view.queryByRole("link", { name });
      expect(link).toHaveAttribute("href", href);
      expect(link?.closest("[inert]")).toBeNull();
    }
  });

  it("분류가 없는 화면의 정적 HTML에서 정렬과 상세 필터는 입력을 받지 않는다", () => {
    const view = prerenderCatalog(
      <ProductCatalog initialList={buildList(["a"])} />,
    );

    for (const name of ["추천순", "상세 필터"]) {
      expect(
        view.getByRole("button", { name }).closest("[inert]"),
      ).not.toBeNull();
    }
  });

  it("분류가 없는 화면은 주소의 조건을 읽은 뒤 링크와 필터에 inert가 없다", () => {
    render(
      <ProductCatalog
        initialList={buildList(["a"])}
        availableCategories={["favor"]}
      />,
    );

    for (const control of [
      screen.getByRole("link", { name: "답례품" }),
      screen.getByRole("link", { name: "상품 검색" }),
      screen.getByRole("button", { name: "추천순" }),
      screen.getByRole("button", { name: "상세 필터" }),
    ]) {
      expect(control.closest("[inert]")).toBeNull();
    }
  });

  it("상품이 없는 분류의 정적 HTML에 빈 안내가 있다", () => {
    const view = prerenderCatalog(
      <ProductCatalog
        initialList={buildList([])}
        category="favor"
        initialSubCategory="soap"
      />,
    );

    expect(view.queryByText("비누 상품이 아직 없어요")).not.toBeNull();
  });

  it("다음 페이지가 있으면 정적 HTML에도 목록 끝 표시 자리가 있다", () => {
    const view = prerenderCatalog(
      <ProductCatalog initialList={buildList(["a"], "n")} />,
    );

    expect(view.queryByTestId("load-more-sentinel")).not.toBeNull();
  });

  it("브라우저에서 마운트하면 필터가 입력을 받는다", () => {
    render(<ProductCatalog initialList={buildList(["a"])} category="favor" />);

    expect(
      screen.getByRole("searchbox", { name: "상품 검색" }).closest("[inert]"),
    ).toBeNull();
  });

  it("검색어와 정렬을 바꾸면 주소에 쓰고 그 조건으로 조회한다", async () => {
    const user = userEvent.setup();
    const requests = recordRequests(() => buildList(["found"]));
    openUrl("/products/favor");
    render(<ProductCatalog initialList={buildList(["a"])} category="favor" />);

    await user.type(
      screen.getByRole("searchbox", { name: "상품 검색" }),
      "abc",
    );
    await waitFor(() => expect(window.location.search).toBe("?q=abc"));
    await user.click(screen.getByRole("button", { name: "추천순" }));
    await user.click(
      await screen.findByRole("menuitemradio", { name: "인기순" }),
    );

    expect(window.location.search).toBe("?q=abc&sort=POPULAR");
    await waitFor(() =>
      expect(requests).toEqual([
        "?category=favor&q=abc",
        "?category=favor&q=abc&sort=POPULAR",
      ]),
    );
  });

  it("화면 안에서 조건이 있는 주소로 이동해 열면 기본 상품 없이 바로 그 조건으로 조회한다", async () => {
    openUrl("/products/favor/sub/candle?q=캔들&price=UNDER-10k");
    const requests = recordRequests(() => buildList(["found"]));
    render(
      <ProductCatalog
        initialList={buildList(["a"])}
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
        ? buildList(["latest"])
        : params.get("cursor")
          ? buildList(["p2"])
          : buildList(["p1"], "next"),
    );
    render(<ProductCatalog initialList={buildList(["a"])} />);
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
    const requests = recordRequests(() => buildList(["popular"]));
    render(<ProductCatalog initialList={buildList(["a"])} />);
    await screen.findByText("상품 popular");

    act(() => openUrl("/products"));

    expect(shownIds()).toEqual(["상품 a"]);
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(requests).toEqual(["?sort=POPULAR"]);
  });

  it("더 불러오거나 다시 시도할 때 서버가 준 첫 페이지를 다시 요청하지 않는다", async () => {
    openUrl("/products/favor/sub/candle");
    let isBroken = true;
    const requests = recordRequests((params) =>
      params.get("cursor") && !isBroken ? buildList(["b"]) : null,
    );
    render(
      <ProductCatalog
        initialList={buildList(["a"], "n")}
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
    render(<ProductCatalog initialList={buildList(["a"], "n")} />);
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
          data: buildList([isSlow ? "slow" : "fast"]),
        });
      }),
    );
    openUrl("/products?sort=POPULAR");
    render(<ProductCatalog initialList={buildList(["a"])} />);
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
      params.get("cursor") ? buildList(["b", "c"]) : buildList(["a", "b"], "n"),
    );
    render(<ProductCatalog initialList={buildList(["a", "b"], "n")} />);

    await waitFor(() => {
      reachListEnd();
      expect(shownIds()).toEqual(["상품 a", "상품 b", "상품 c"]);
    });
  });

  it("더 불러온 뒤 화면을 다시 열면 이전 목록 대신 서버가 준 새 첫 페이지를 보여준다", async () => {
    recordRequests((params) =>
      params.get("cursor") ? buildList(["c"]) : buildList(["a"], "n"),
    );
    const { unmount } = render(
      <ProductCatalog initialList={buildList(["a"], "n")} />,
    );
    await waitFor(() => {
      reachListEnd();
      expect(shownIds()).toEqual(["상품 a", "상품 c"]);
    });
    unmount();

    render(<ProductCatalog initialList={buildList(["new", "a"], "n2")} />);

    expect(shownIds()).toEqual(["상품 new", "상품 a"]);
  });

  it("조회에 실패하면 안내를 보여주고 다시 시도하면 목록을 보여준다", async () => {
    openUrl("/products/favor?q=캔들");
    let isBroken = true;
    recordRequests(() => (isBroken ? null : buildList(["found"])));
    render(<ProductCatalog initialList={buildList(["a"])} category="favor" />);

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
      if (!params.get("cursor")) return buildList(["a"], "n");
      return isBroken ? null : buildList(["b"]);
    });
    render(<ProductCatalog initialList={buildList(["a"], "n")} />);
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
    openUrl("/products/favor/sub/candle?utm=x&q=없는상품");
    recordRequests(() => buildList([]));
    render(
      <ProductCatalog
        initialList={buildList([])}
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
    expect(window.location.search).toBe("?utm=x");
  });

  it("상품이 없는 소분류에서 정렬만 바꾸면 필터 초기화 대신 소분류 안내를 보여준다", async () => {
    openUrl("/products/favor/sub/soap?sort=POPULAR");
    const requests = recordRequests(() => buildList([]));
    render(
      <ProductCatalog
        initialList={buildList([])}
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

  it("분류가 없는 화면은 검색창 대신 상품 검색 링크를 보여주고 정렬과 상세 필터를 남긴다", () => {
    render(<ProductCatalog initialList={buildList(["a"])} />);

    expect(screen.getByRole("link", { name: "상품 검색" })).toHaveAttribute(
      "href",
      "/products/search",
    );
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "추천순" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "상세 필터" }),
    ).toBeInTheDocument();
  });

  it("분류가 없는 화면은 주소의 q를 무시해 서버가 준 첫 페이지를 보여주고 다음 페이지에도 보내지 않는다", async () => {
    openUrl("/products?q=캔들");
    const requests = recordRequests(() => buildList(["b"]));
    render(<ProductCatalog initialList={buildList(["a"], "n")} />);

    expect(shownIds()).toEqual(["상품 a"]);
    await waitFor(() => {
      reachListEnd();
      expect(shownIds()).toEqual(["상품 a", "상품 b"]);
    });
    expect(requests).toEqual(["?cursor=n"]);
  });

  it("분류가 없는 화면은 다른 조건으로 조회할 때도 q를 요청에 넣지 않는다", async () => {
    openUrl("/products?q=캔들&sort=POPULAR");
    const requests = recordRequests(() => buildList(["popular"]));
    render(<ProductCatalog initialList={buildList(["a"])} />);

    expect(await screen.findByText("상품 popular")).toBeInTheDocument();
    expect(requests).toEqual(["?sort=POPULAR"]);
  });

  it("분류가 없는 화면은 q만 있는 빈 목록을 필터 결과로 보지 않는다", async () => {
    openUrl("/products?q=캔들");
    recordRequests(() => buildList([]));
    render(<ProductCatalog initialList={buildList([])} />);

    expect(
      await screen.findByText("상품을 준비 중에 있습니다"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "필터 초기화" }),
    ).not.toBeInTheDocument();
  });
});
