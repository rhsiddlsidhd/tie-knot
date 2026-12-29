import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { http, HttpResponse } from "msw";
import {
  createContext,
  Suspense,
  useContext,
  useEffect,
  useState,
} from "react";
import { SWRConfig, type Cache } from "swr";
import { describe, expect, it, vi } from "vitest";

import { mswServer } from "@test/support/fake-servers/msw-server";
import type { OffsetList } from "@/domain/offset";
import { useOffsetListQuery } from "./useOffsetListQuery";
import { useOffsetTableList } from "./useOffsetTableList";

const SearchParamsContext = createContext(new URLSearchParams());

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/reviews",
  useSearchParams: () => useContext(SearchParamsContext),
}));

interface Row {
  id: string;
}

const buildPage = (page: number, id: string): OffsetList<Row> => ({
  items: [{ id }],
  page,
  limit: 1,
  total: 2,
  totalPages: 2,
});

const recordRequests = (
  respond: (url: URL) => OffsetList<Row> | Promise<OffsetList<Row>>,
) => {
  const requests: string[] = [];
  mswServer.use(
    http.get("http://localhost/api/admin/reviews", async ({ request }) => {
      const url = new URL(request.url);
      requests.push(url.pathname + url.search);
      return HttpResponse.json({ success: true, data: await respond(url) });
    }),
  );
  return requests;
};

const ReviewList = () => {
  const { listKey, query, setPage, replacePage } = useOffsetListQuery({
    endpoint: "/api/admin/reviews",
    sortKeys: ["createdAt"],
  });
  const { list, isPending } = useOffsetTableList<Row>({
    listKey,
    page: query.page,
    replacePage,
  });

  return (
    <>
      <output aria-busy={isPending}>
        조회 {query.page} / 응답 {list.page} / {list.items[0]?.id}
      </output>
      <button onClick={() => setPage(1)}>1페이지</button>
      <button onClick={() => setPage(2)}>2페이지</button>
    </>
  );
};

const ReviewPage = ({ search }: { search: string }) => {
  const [searchParams, setSearchParams] = useState(new URLSearchParams(search));

  // Next.js처럼 바뀐 주소를 microtask에서 반영한다. 호출한 쪽의 transition 범위는 그 전에 끝난다.
  useEffect(() => {
    const applyUrl: typeof window.history.pushState = (_state, _title, url) =>
      queueMicrotask(() =>
        setSearchParams(
          new URL(String(url), window.location.href).searchParams,
        ),
      );
    const pushState = vi
      .spyOn(window.history, "pushState")
      .mockImplementation(applyUrl);
    const replaceState = vi
      .spyOn(window.history, "replaceState")
      .mockImplementation(applyUrl);
    return () => {
      pushState.mockRestore();
      replaceState.mockRestore();
    };
  }, []);

  return (
    <SearchParamsContext.Provider value={searchParams}>
      <Suspense fallback={<p>불러오는 중</p>}>
        <ReviewList />
      </Suspense>
    </SearchParamsContext.Provider>
  );
};

const renderList = (
  id: string,
  provider: () => Cache = () => new Map(),
  search = "",
) =>
  render(
    <SWRConfig
      value={{
        provider,
        fallback: { "/api/admin/reviews?page=1": buildPage(1, id) },
      }}
    >
      <ReviewPage search={search} />
    </SWRConfig>,
  );

describe("useOffsetTableList와 SWRConfig fallback", () => {
  it("3페이지로 진입하면 기본 행 대신 로딩을 표시하고 3페이지만 한 번 조회한다", async () => {
    const thirdPage = Promise.withResolvers<OffsetList<Row>>();
    const requests = recordRequests(() => thirdPage.promise);

    await act(async () => {
      renderList("initial", undefined, "?page=3");
    });

    expect(screen.getByText("불러오는 중")).toBeVisible();
    expect(screen.queryByText(/initial/)).not.toBeInTheDocument();

    thirdPage.resolve({ ...buildPage(3, "third"), total: 3, totalPages: 3 });
    expect(await screen.findByText("조회 3 / 응답 3 / third")).toBeVisible();
    expect(screen.queryByText("불러오는 중")).not.toBeInTheDocument();
    expect(requests).toEqual(["/api/admin/reviews?page=3"]);
  });

  it("첫 렌더에 캐시 데이터가 비어 있어도 로딩 표시 없이 fallback 행을 보여준다", async () => {
    const cache: Cache = new Map();
    const response = Promise.withResolvers<OffsetList<Row>>();
    recordRequests(() => response.promise);

    renderList("initial", () => cache);

    expect(screen.queryByText("불러오는 중")).not.toBeInTheDocument();
    expect(screen.getByText("조회 1 / 응답 1 / initial")).toBeVisible();
    expect(cache.get("/api/admin/reviews?page=1")?.data).toBeUndefined();

    response.resolve(buildPage(1, "server"));
    await screen.findByText("조회 1 / 응답 1 / server");
    expect(cache.get("/api/admin/reviews?page=1")?.data).toMatchObject({
      items: [{ id: "server" }],
    });
  });

  it("첫 마운트에서 같은 키를 한 번 재검증하고 fallback 행을 서버 행으로 교체한다", async () => {
    const requests = recordRequests(() => buildPage(1, "server"));

    renderList("initial");

    expect(screen.getByText("조회 1 / 응답 1 / initial")).toBeVisible();
    expect(await screen.findByText("조회 1 / 응답 1 / server")).toBeVisible();
    expect(requests).toEqual(["/api/admin/reviews?page=1"]);
  });

  it("2페이지 응답 전에는 1페이지의 행을 유지하고 응답 후 2페이지로 바뀐다", async () => {
    const secondPage = Promise.withResolvers<OffsetList<Row>>();
    const requests = recordRequests((url) =>
      url.searchParams.get("page") === "2"
        ? secondPage.promise
        : buildPage(1, "server"),
    );
    renderList("initial");
    await screen.findByText("조회 1 / 응답 1 / server");

    await act(async () => {
      fireEvent.click(screen.getByText("2페이지"));
    });

    await waitFor(() =>
      expect(requests).toContain("/api/admin/reviews?page=2"),
    );
    expect(screen.queryByText("불러오는 중")).not.toBeInTheDocument();
    expect(screen.getByText("조회 2 / 응답 1 / server")).toHaveAttribute(
      "aria-busy",
      "true",
    );

    secondPage.resolve(buildPage(2, "second"));
    expect(await screen.findByText("조회 2 / 응답 2 / second")).toHaveAttribute(
      "aria-busy",
      "false",
    );
    expect(requests).toEqual([
      "/api/admin/reviews?page=1",
      "/api/admin/reviews?page=2",
    ]);
  });

  it("이미 조회한 1페이지로 돌아가면 재조회 응답을 기다리지 않고 저장된 행을 보여준다", async () => {
    const refreshedPage = Promise.withResolvers<OffsetList<Row>>();
    let firstPageRequestCount = 0;
    recordRequests((url) => {
      if (url.searchParams.get("page") === "2") return buildPage(2, "second");
      firstPageRequestCount += 1;
      return firstPageRequestCount === 1
        ? buildPage(1, "server")
        : refreshedPage.promise;
    });
    renderList("initial");
    await screen.findByText("조회 1 / 응답 1 / server");
    await act(async () => {
      fireEvent.click(screen.getByText("2페이지"));
    });
    await screen.findByText("조회 2 / 응답 2 / second");

    await act(async () => {
      fireEvent.click(screen.getByText("1페이지"));
    });

    expect(screen.getByText("조회 1 / 응답 1 / server")).toHaveAttribute(
      "aria-busy",
      "false",
    );
    refreshedPage.resolve(buildPage(1, "server"));
  });

  it("같은 캐시로 재진입하면 새 fallback보다 이전 서버 행을 먼저 보여주고 한 번 더 재검증한다", async () => {
    const cache: Cache = new Map();
    const provider = () => cache;
    let id = "previous";
    const requests = recordRequests(() => buildPage(1, id));
    const first = renderList("initial", provider);
    await screen.findByText("조회 1 / 응답 1 / previous");
    expect(requests).toEqual(["/api/admin/reviews?page=1"]);
    first.unmount();

    id = "latest";
    renderList("new-fallback", provider);

    expect(screen.getByText("조회 1 / 응답 1 / previous")).toBeVisible();
    expect(await screen.findByText("조회 1 / 응답 1 / latest")).toBeVisible();
    expect(requests).toEqual([
      "/api/admin/reviews?page=1",
      "/api/admin/reviews?page=1",
    ]);
  });
});
