import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mswServer } from "@test/support/fake-servers/msw-server";
import type { ReviewJson, ReviewListPage } from "@/domain/review";

vi.mock("next/navigation", async () => ({
  useSearchParams: (await import("@test/support/setup/use-url-search-params"))
    .useUrlSearchParams,
  usePathname: () => window.location.pathname,
}));

import { ReviewsSection } from "./ReviewsSection";

const buildReview = (id: string): ReviewJson => ({
  id,
  productId: "p1",
  authorName: "김*준",
  rating: 5,
  content: `리뷰 ${id}`,
  images: [],
  createdAt: new Date("2026-08-20T00:00:00.000Z"),
  updatedAt: new Date("2026-08-20T00:00:00.000Z"),
});

const buildPage = (
  ids: string[],
  nextCursor: string | null = null,
): ReviewListPage => ({ items: ids.map(buildReview), nextCursor });

// respond가 null이면 서버 오류를 돌려준다. Promise를 돌려주면 응답을 미룬다.
const recordRequests = (
  respond: (
    params: URLSearchParams,
  ) => ReviewListPage | null | Promise<ReviewListPage | null>,
) => {
  const requests: string[] = [];
  mswServer.use(
    http.get(
      "http://localhost/api/products/p1/reviews",
      async ({ request }) => {
        const url = new URL(request.url);
        requests.push(url.search);
        const data = await respond(url.searchParams);
        return data
          ? HttpResponse.json({ success: true, data })
          : HttpResponse.json(
              { success: false, error: { status: 500, message: "서버 원문" } },
              { status: 500 },
            );
      },
    ),
  );
  return requests;
};

const holdResponse = (page: ReviewListPage) => {
  let release = () => {};
  const response = new Promise<ReviewListPage>((resolve) => {
    release = () => resolve(page);
  });
  return { response, release };
};

const renderSection = (firstReviews: ReviewListPage) =>
  render(<ReviewsSection productId="p1" firstReviews={firstReviews} />);

const openUrl = (url: string) => window.history.replaceState(null, "", url);
const shownReviews = () =>
  screen.queryAllByText(/^리뷰 \w+$/).map((element) => element.textContent);
const click = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));
// 나가지 말아야 할 요청이 나갈 시간을 준다.
const settle = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 50)));

const ERROR_MESSAGE = "리뷰를 불러오지 못했어요. 잠시 후 다시 시도해주세요.";
const EMPTY_MESSAGE = "아직 작성된 리뷰가 없습니다.";

describe("ReviewsSection 리뷰 조회", () => {
  beforeEach(() => {
    openUrl("/products/favor/p1");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("최신순이면 서버가 준 첫 리뷰를 요청 없이 보여준다", async () => {
    const requests = recordRequests(() => buildPage(["x"]));

    renderSection(buildPage(["a", "b"], "c1"));
    await settle();

    expect(shownReviews()).toEqual(["리뷰 a", "리뷰 b"]);
    expect(requests).toEqual([]);
  });

  it("탭으로 돌아와도 첫 페이지를 요청하지 않는다", async () => {
    const requests = recordRequests(() => buildPage(["x"]));
    // SWR은 화면을 연 뒤 5초 동안 포커스를 무시한다.
    const now = Date.now();
    renderSection(buildPage(["a"], "c1"));
    vi.spyOn(Date, "now").mockReturnValue(now + 60_000);

    act(() => void window.dispatchEvent(new Event("focus")));
    await settle();

    expect(requests).toEqual([]);
    expect(shownReviews()).toEqual(["리뷰 a"]);
  });

  it("더보기를 누르면 첫 페이지를 다시 요청하지 않고 다음 리뷰를 뒤에 붙인다", async () => {
    const requests = recordRequests(() => buildPage(["b"]));
    renderSection(buildPage(["a"], "c1"));

    await click("더보기");

    expect(await screen.findByText("리뷰 b")).toBeInTheDocument();
    expect(shownReviews()).toEqual(["리뷰 a", "리뷰 b"]);
    expect(requests).toEqual(["?cursor=c1"]);
    expect(screen.queryByRole("button", { name: "더보기" })).toBeNull();
  });

  it("두 페이지에 겹친 리뷰는 나중에 조회한 값을 처음 자리에 한 번만 보여준다", async () => {
    recordRequests(() => ({
      items: [
        { ...buildReview("b"), content: "리뷰 bEdited" },
        buildReview("c"),
      ],
      nextCursor: null,
    }));
    renderSection(buildPage(["a", "b", "d"], "c1"));

    await click("더보기");

    expect(await screen.findByText("리뷰 c")).toBeInTheDocument();
    expect(shownReviews()).toEqual([
      "리뷰 a",
      "리뷰 bEdited",
      "리뷰 d",
      "리뷰 c",
    ]);
  });

  it("다음 페이지를 조회하는 동안에는 더보기를 누를 수 없다", async () => {
    const held = holdResponse(buildPage(["b"], "c2"));
    const requests = recordRequests(() => held.response);
    renderSection(buildPage(["a"], "c1"));

    await click("더보기");

    const enabledButtons = screen
      .queryAllByRole("button", { name: "더보기" })
      .filter((button) => !button.hasAttribute("disabled"));
    expect(enabledButtons).toEqual([]);
    held.release();
    expect(await screen.findByText("리뷰 b")).toBeInTheDocument();
    expect(requests).toEqual(["?cursor=c1"]);
    expect(screen.getByRole("button", { name: "더보기" })).toBeEnabled();
  });

  it("조회해 온 리뷰의 작성일도 한국 날짜로 보여준다", async () => {
    vi.stubEnv("TZ", "UTC");
    recordRequests(() => ({
      items: [
        {
          ...buildReview("b"),
          createdAt: new Date("2026-09-30T15:30:00.000Z"),
        },
      ],
      nextCursor: null,
    }));
    renderSection(buildPage(["a"], "c1"));

    await click("더보기");

    expect(await screen.findByText("2026.10.1")).toBeInTheDocument();
  });

  it("정렬을 고르면 다른 쿼리를 남긴 채 주소에 정렬을 쓰고 첫 페이지부터 조회한다", async () => {
    openUrl("/products/favor/p1?utm_source=share");
    const requests = recordRequests((params) =>
      params.get("sort") ? buildPage(["low"]) : buildPage(["b"], "c2"),
    );
    renderSection(buildPage(["a"], "c1"));
    await click("더보기");
    await screen.findByText("리뷰 b");

    await click("평점 낮은순");

    expect(await screen.findByText("리뷰 low")).toBeInTheDocument();
    expect(shownReviews()).toEqual(["리뷰 low"]);
    expect(window.location.search).toBe("?utm_source=share&sort=RATING_LOW");
    expect(requests).toEqual(["?cursor=c1", "?sort=RATING_LOW"]);
    expect(screen.getByRole("button", { name: "평점 낮은순" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "최신순" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("최신순을 고르면 정렬 쿼리만 지우고 서버가 준 첫 리뷰를 요청 없이 보여준다", async () => {
    openUrl("/products/favor/p1?utm_source=share&sort=RATING_HIGH");
    const requests = recordRequests(() => buildPage(["high"]));
    renderSection(buildPage(["a"]));
    await screen.findByText("리뷰 high");

    await click("최신순");
    await settle();

    expect(window.location.search).toBe("?utm_source=share");
    expect(shownReviews()).toEqual(["리뷰 a"]);
    expect(requests).toEqual(["?sort=RATING_HIGH"]);
  });

  it("다른 정렬의 응답이 오기 전에는 최신순 리뷰를 결과로 보여주지 않는다", async () => {
    openUrl("/products/favor/p1?sort=RATING_HIGH");
    const held = holdResponse(buildPage(["high"]));
    const requests = recordRequests(() => held.response);

    renderSection(buildPage(["a"]));
    await settle();

    expect(requests).toEqual(["?sort=RATING_HIGH"]);
    expect(shownReviews()).toEqual([]);
    expect(screen.queryByText(EMPTY_MESSAGE)).toBeNull();
    held.release();
    expect(await screen.findByText("리뷰 high")).toBeInTheDocument();
  });

  it("다른 정렬에서 더보기를 누르면 같은 정렬의 다음 페이지를 뒤에 붙인다", async () => {
    openUrl("/products/favor/p1?sort=RATING_HIGH");
    const requests = recordRequests((params) =>
      params.get("cursor") ? buildPage(["h2"]) : buildPage(["h1"], "n"),
    );
    renderSection(buildPage(["a"]));
    await screen.findByText("리뷰 h1");

    await click("더보기");

    expect(await screen.findByText("리뷰 h2")).toBeInTheDocument();
    expect(shownReviews()).toEqual(["리뷰 h1", "리뷰 h2"]);
    expect(requests).toEqual([
      "?sort=RATING_HIGH",
      "?sort=RATING_HIGH&cursor=n",
    ]);
  });

  it("다음 페이지 조회에 실패하면 앞의 리뷰를 남기고 서버 원문 없이 안내한다", async () => {
    recordRequests(() => null);
    renderSection(buildPage(["a"], "c1"));

    await click("더보기");

    expect(await screen.findByRole("alert")).toHaveTextContent(ERROR_MESSAGE);
    expect(
      screen.getByRole("button", { name: "다시 시도" }),
    ).toBeInTheDocument();
    expect(shownReviews()).toEqual(["리뷰 a"]);
    expect(screen.queryByText("서버 원문")).toBeNull();
  });

  it("다시 시도하면 실패한 페이지만 요청해 뒤에 붙인다", async () => {
    let isBroken = true;
    const requests = recordRequests((params) => {
      if (params.get("cursor") === "c1") return buildPage(["b"], "c2");
      return isBroken ? null : buildPage(["c"]);
    });
    renderSection(buildPage(["a"], "c1"));
    await click("더보기");
    await screen.findByText("리뷰 b");
    await click("더보기");
    await screen.findByRole("alert");
    isBroken = false;

    await click("다시 시도");

    expect(await screen.findByText("리뷰 c")).toBeInTheDocument();
    expect(shownReviews()).toEqual(["리뷰 a", "리뷰 b", "리뷰 c"]);
    expect(requests).toEqual(["?cursor=c1", "?cursor=c2", "?cursor=c2"]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("정렬한 첫 페이지 조회에 실패하면 안내하고 다시 시도해 보여준다", async () => {
    openUrl("/products/favor/p1?sort=RATING_HIGH");
    let isBroken = true;
    const requests = recordRequests(() =>
      isBroken ? null : buildPage(["high"]),
    );
    renderSection(buildPage(["a"]));
    expect(await screen.findByRole("alert")).toHaveTextContent(ERROR_MESSAGE);
    expect(shownReviews()).toEqual([]);
    expect(screen.queryByText(EMPTY_MESSAGE)).toBeNull();
    isBroken = false;

    await click("다시 시도");

    expect(await screen.findByText("리뷰 high")).toBeInTheDocument();
    expect(requests).toEqual(["?sort=RATING_HIGH", "?sort=RATING_HIGH"]);
  });

  it("더 불러온 뒤 화면을 다시 열면 이전 캐시 대신 새 첫 리뷰를 보여준다", async () => {
    recordRequests(() => buildPage(["old2"]));
    const { unmount } = renderSection(buildPage(["old"], "c1"));
    await click("더보기");
    await screen.findByText("리뷰 old2");
    unmount();

    renderSection(buildPage(["new"], "c1"));

    expect(shownReviews()).toEqual(["리뷰 new"]);
  });
});
