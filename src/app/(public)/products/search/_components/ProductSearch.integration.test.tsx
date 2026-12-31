import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Suspense } from "react";
import { renderToString } from "react-dom/server";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mswServer } from "@test/support/fake-servers/msw-server";
import type { Product, PublicProductListPage } from "@/domain/product";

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

import { ProductSearch } from "./ProductSearch";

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
const searchbox = () => screen.getByRole("searchbox", { name: "상품 검색" });
const waitForRequests = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 50)));

// 검색어별 첫 응답을 release할 때까지 붙잡는다. delivered는 그 응답이 나가면 끝난다.
const holdFirstResponse = (heldQuery: string) => {
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let markDelivered = () => {};
  const delivered = new Promise<void>((resolve) => {
    markDelivered = resolve;
  });
  const requests: string[] = [];
  let isHeld = false;
  mswServer.use(
    http.get(
      "http://localhost/api/products",
      async ({ request, requestId }) => {
        const url = new URL(request.url);
        const q = url.searchParams.get("q") ?? "";
        const cursor = url.searchParams.get("cursor");
        requests.push(decodeURIComponent(url.search));
        const data = cursor
          ? buildPage([`${q}2`])
          : buildPage([`${q}1`], "next");
        if (q === heldQuery && !isHeld) {
          isHeld = true;
          await gate;
          mswServer.events.on("response:mocked", (event) => {
            if (event.requestId === requestId) markDelivered();
          });
        }
        return HttpResponse.json({ success: true, data });
      },
    ),
  );
  const deliver = () =>
    act(async () => {
      release();
      await delivered;
      mswServer.events.removeAllListeners();
      // 받은 응답을 SWR이 처리할 차례를 준다.
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  return { requests, deliver };
};

describe("ProductSearch", () => {
  beforeEach(() => {
    prerender.isActive = false;
    openUrl("/products/search");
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

  it.each(["", "?sort=POPULAR&price=10k-30k"])(
    "검색어가 없는 주소(%j)는 요청하지 않고 검색어 입력 안내를 보여준다",
    async (search) => {
      openUrl(`/products/search${search}`);
      const requests = recordRequests(() => buildPage(["x"]));
      render(<ProductSearch />);

      expect(screen.getByText("검색어를 입력해주세요")).toBeInTheDocument();
      await waitForRequests();
      expect(requests).toEqual([]);
      expect(shownIds()).toEqual([]);
    },
  );

  it("검색창, 정렬, 상세 필터를 보여주고 분류 버튼과 분류 링크는 없다", () => {
    render(<ProductSearch />);

    expect(searchbox()).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "추천순" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "상세 필터" }),
    ).toBeInTheDocument();
    for (const name of ["전체", "답례품", "초대장"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name })).not.toBeInTheDocument();
    }
  });

  it("검색어 없이 열면 검색창에 포커스가 간다", () => {
    render(<ProductSearch />);

    expect(searchbox()).toHaveFocus();
  });

  it("검색어가 있는 주소로 열면 검색창으로 포커스를 옮기지 않는다", async () => {
    openUrl("/products/search?q=캔들");
    recordRequests(() => buildPage(["found"]));
    render(<ProductSearch />);

    expect(await screen.findByText("상품 found")).toBeInTheDocument();
    expect(searchbox()).not.toHaveFocus();
  });

  it("주소의 검색어, 정렬, 가격대로 분류 없이 조회해 결과를 보여준다", async () => {
    openUrl("/products/search?q=캔들&sort=POPULAR&price=UNDER-10k");
    const requests = recordRequests(() => buildPage(["found"]));
    render(<ProductSearch />);

    expect(await screen.findByText("상품 found")).toBeInTheDocument();
    expect(searchbox()).toHaveValue("캔들");
    expect(requests).toEqual(["?q=캔들&sort=POPULAR&price=UNDER-10k"]);
  });

  it("기본값인 조건과 주소의 분류 값은 요청에 넣지 않는다", async () => {
    openUrl(
      "/products/search?q=캔들&sort=RECOMMENDED&price=ALL&category=favor",
    );
    const requests = recordRequests(() => buildPage(["found"]));
    render(<ProductSearch />);

    expect(await screen.findByText("상품 found")).toBeInTheDocument();
    expect(requests).toEqual(["?q=캔들"]);
  });

  it("검색어를 입력하면 주소에 쓰고 그 검색어로 조회한다", async () => {
    const requests = recordRequests(() => buildPage(["found"]));
    render(<ProductSearch />);

    await userEvent.type(searchbox(), "abc");

    expect(await screen.findByText("상품 found")).toBeInTheDocument();
    expect(window.location.search).toBe("?q=abc");
    expect(requests).toEqual(["?q=abc"]);
  });

  it("검색어를 지우면 이전 결과 대신 검색어 입력 안내를 보여준다", async () => {
    openUrl("/products/search?q=a");
    recordRequests(() => buildPage(["found"]));
    render(<ProductSearch />);
    await screen.findByText("상품 found");

    await userEvent.clear(searchbox());

    expect(
      await screen.findByText("검색어를 입력해주세요"),
    ).toBeInTheDocument();
    expect(shownIds()).toEqual([]);
  });

  it("목록 끝에 닿으면 같은 검색어로 다음 페이지를 이어 읽는다", async () => {
    openUrl("/products/search?q=a");
    const requests = recordRequests((params) =>
      params.get("cursor") ? buildPage(["p2"]) : buildPage(["p1"], "next"),
    );
    render(<ProductSearch />);
    await screen.findByText("상품 p1");

    await waitFor(() => {
      reachListEnd();
      expect(shownIds()).toEqual(["상품 p1", "상품 p2"]);
    });
    expect(requests).toEqual(["?q=a", "?cursor=next&q=a"]);
  });

  it("조회 중에는 결과 없음 안내를 보여주지 않는다", async () => {
    openUrl("/products/search?q=a");
    let respond = () => {};
    const response = new Promise<void>((resolve) => {
      respond = resolve;
    });
    mswServer.use(
      http.get("http://localhost/api/products", async () => {
        await response;
        return HttpResponse.json({ success: true, data: buildPage(["found"]) });
      }),
    );
    render(<ProductSearch />);

    expect(searchbox()).toBeInTheDocument();
    expect(screen.queryByText("검색결과가 없습니다")).not.toBeInTheDocument();
    expect(
      screen.queryByText("조건에 맞는 상품이 없어요"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("검색어를 입력해주세요")).not.toBeInTheDocument();
    respond();
    expect(await screen.findByText("상품 found")).toBeInTheDocument();
  });

  it("조회 중에 검색어를 지우면 늦은 응답을 보여주지 않고, 같은 검색어로 돌아오면 다음 페이지까지 읽는다", async () => {
    openUrl("/products/search?q=a");
    const { requests, deliver } = holdFirstResponse("a");
    render(<ProductSearch />);
    await waitFor(() => expect(requests).toEqual(["?q=a"]));

    await userEvent.clear(searchbox());
    expect(
      await screen.findByText("검색어를 입력해주세요"),
    ).toBeInTheDocument();
    await deliver();

    expect(screen.getByText("검색어를 입력해주세요")).toBeInTheDocument();
    expect(shownIds()).toEqual([]);

    await userEvent.type(searchbox(), "a");

    expect(await screen.findByText("상품 a1")).toBeInTheDocument();
    await waitFor(() => {
      reachListEnd();
      expect(shownIds()).toEqual(["상품 a1", "상품 a2"]);
    });
  });

  it("앞 검색어의 응답이 늦게 도착해도 나중 검색어의 결과를 유지한다", async () => {
    openUrl("/products/search?q=a");
    const { requests, deliver } = holdFirstResponse("a");
    render(<ProductSearch />);
    await waitFor(() => expect(requests).toEqual(["?q=a"]));

    await userEvent.type(searchbox(), "{Backspace}b");
    expect(await screen.findByText("상품 b1")).toBeInTheDocument();
    await deliver();

    expect(shownIds()).toEqual(["상품 b1"]);
    expect(window.location.search).toBe("?q=b");
  });

  it.each(["?q=없는상품", "?q=없는상품&sort=POPULAR"])(
    "가격대를 고르지 않은 주소(%j)의 결과가 없으면 검색 결과 없음 안내를 보여준다",
    async (search) => {
      openUrl(`/products/search${search}`);
      recordRequests(() => buildPage([]));
      render(<ProductSearch />);

      expect(
        await screen.findByText("검색결과가 없습니다"),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/'없는상품'와 일치하는 상품을 찾지 못했어요\./),
      ).toBeInTheDocument();
      expect(
        screen.queryByText("조건에 맞는 상품이 없어요"),
      ).not.toBeInTheDocument();
    },
  );

  it("가격대를 고른 결과가 없으면 필터 초기화가 가격대만 지우고 검색어와 정렬을 남긴다", async () => {
    openUrl("/products/search?q=a&sort=POPULAR&price=OVER-50k");
    recordRequests((params) =>
      params.get("price") ? buildPage([]) : buildPage(["found"]),
    );
    render(<ProductSearch />);

    expect(
      await screen.findByText("조건에 맞는 상품이 없어요"),
    ).toBeInTheDocument();
    expect(screen.queryByText("검색결과가 없습니다")).not.toBeInTheDocument();
    // 펼친 상세 필터와 그 아래 빈 결과 안내에 같은 이름의 버튼이 하나씩 있다.
    const resetButtons = screen.getAllByRole("button", { name: "필터 초기화" });
    expect(resetButtons).toHaveLength(2);
    await userEvent.click(resetButtons[1] as HTMLElement);

    expect(window.location.search).toBe("?q=a&sort=POPULAR");
    expect(await screen.findByText("상품 found")).toBeInTheDocument();
  });

  it("조회에 실패하면 고정 문구를 보여주고 다시 시도하면 결과를 보여준다", async () => {
    openUrl("/products/search?q=a");
    let isBroken = true;
    recordRequests(() => (isBroken ? null : buildPage(["found"])));
    render(<ProductSearch />);

    const retry = await screen.findByRole("button", { name: "다시 시도" });
    expect(
      screen.getByText("상품을 불러오지 못했어요. 잠시 후 다시 시도해주세요."),
    ).toBeInTheDocument();
    expect(screen.queryByText("서버 원문")).not.toBeInTheDocument();
    isBroken = false;
    await userEvent.click(retry);

    expect(await screen.findByText("상품 found")).toBeInTheDocument();
  });

  it("화면을 다시 열면 이전에 불러온 결과를 쓰지 않고 새로 조회한다", async () => {
    openUrl("/products/search?q=a");
    let id = "old";
    recordRequests(() => buildPage([id]));
    const { unmount } = render(<ProductSearch />);
    await screen.findByText("상품 old");
    unmount();
    id = "new";

    render(<ProductSearch />);

    expect(shownIds()).toEqual([]);
    expect(await screen.findByText("상품 new")).toBeInTheDocument();
  });

  it("정적 HTML에는 주소와 상관없이 입력을 받지 않는 기본 조건의 필터가 있다", () => {
    openUrl("/products/search?q=a&sort=POPULAR");
    prerender.isActive = true;
    const container = document.createElement("div");
    // 바깥 Suspense는 fallback이 없을 때 예외 대신 빈 화면이 되게 한다.
    container.innerHTML = renderToString(
      <Suspense fallback={null}>
        <ProductSearch />
      </Suspense>,
    );
    const view = within(container);

    const input = view.queryByRole("searchbox", { name: "상품 검색" });
    expect(input).toHaveValue("");
    expect(input?.closest("[inert]")).toBeTruthy();
    expect(view.queryByRole("button", { name: "추천순" })).not.toBeNull();
    expect(view.queryByRole("link", { name: "답례품" })).toBeNull();
  });
});
