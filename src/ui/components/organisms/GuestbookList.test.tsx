import { useRef, type ComponentProps, type RefObject } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  assert,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { GuestbookList } from "./GuestbookList";

type GuestbookListProps = ComponentProps<typeof GuestbookList>;
type RefFreeProps = Omit<
  GuestbookListProps,
  "scrollContainerRef" | "sentinelRef"
>;

// scrollContainerRef/sentinelRef는 RefObject라 실제 useRef로 감싼 wrapper 없이는
// hasMore=true일 때 sentinel 엘리먼트가 실제로 마운트되는지 관찰할 수 없다.
const renderGuestbookList = (props: RefFreeProps) => {
  let scrollContainerRef!: RefObject<HTMLDivElement | null>;
  let sentinelRef!: RefObject<HTMLDivElement | null>;

  const Wrapper = () => {
    scrollContainerRef = useRef<HTMLDivElement>(null);
    sentinelRef = useRef<HTMLDivElement>(null);
    return (
      <GuestbookList
        {...props}
        scrollContainerRef={scrollContainerRef}
        sentinelRef={sentinelRef}
      />
    );
  };

  const utils = render(<Wrapper />);
  return {
    ...utils,
    getSentinelRef: () => sentinelRef,
    getScrollContainerRef: () => scrollContainerRef,
  };
};

const items: GuestbookListProps["items"] = [
  { id: "1", author: "작성자1", message: "메시지1" },
  { id: "2", author: "작성자2", message: "메시지2" },
];

describe("GuestbookList", () => {
  it("status가 loading이면 로딩 문구를 보여준다", () => {
    renderGuestbookList({
      status: "loading",
      items: [],
      hasMore: false,
      onDeleteClick: vi.fn(),
    });

    expect(screen.getByText("방명록을 불러오는 중입니다.")).toBeInTheDocument();
  });

  it("status가 ready이고 목록이 비어있으면 빈 상태 문구를 보여준다", () => {
    renderGuestbookList({
      status: "ready",
      items: [],
      hasMore: false,
      onDeleteClick: vi.fn(),
    });

    expect(screen.getByText("등록된 방명록이 없습니다.")).toBeInTheDocument();
  });

  it("항목을 작성자/메시지와 함께 렌더링한다", () => {
    renderGuestbookList({
      status: "ready",
      items,
      hasMore: false,
      onDeleteClick: vi.fn(),
    });

    expect(screen.getByText("작성자1")).toBeInTheDocument();
    expect(screen.getByText("메시지1")).toBeInTheDocument();
    expect(screen.getByText("작성자2")).toBeInTheDocument();
    expect(screen.getByText("메시지2")).toBeInTheDocument();
  });

  it("삭제 버튼을 클릭하면 해당 항목의 id로 onDeleteClick을 호출한다", async () => {
    const user = userEvent.setup();
    const onDeleteClick = vi.fn();
    renderGuestbookList({
      status: "ready",
      items,
      hasMore: false,
      onDeleteClick,
    });

    await user.click(
      screen.getByRole("button", { name: "작성자1님의 글 삭제" }),
    );

    expect(onDeleteClick).toHaveBeenCalledWith("1");
  });

  it("onDeleteClick이 없으면 항목은 보여주고 삭제 버튼은 렌더링하지 않는다", () => {
    renderGuestbookList({ status: "ready", items, hasMore: false });

    expect(screen.getByText("메시지1")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("hasMore가 true면 무한스크롤 sentinel을 마운트한다", () => {
    const { getSentinelRef } = renderGuestbookList({
      status: "ready",
      items,
      hasMore: true,
      onDeleteClick: vi.fn(),
    });

    expect(getSentinelRef().current).not.toBeNull();
  });

  it("hasMore가 false면 sentinel을 마운트하지 않는다", () => {
    const { getSentinelRef } = renderGuestbookList({
      status: "ready",
      items,
      hasMore: false,
      onDeleteClick: vi.fn(),
    });

    expect(getSentinelRef().current).toBeNull();
  });
});

describe("GuestbookList의 아래쪽 표시", () => {
  let notifyResizeCallbacks: (() => void)[] = [];

  beforeEach(() => {
    notifyResizeCallbacks = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          notifyResizeCallbacks.push(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // jsdom은 높이를 계산하지 않으므로 브라우저가 줄 값을 지정한다.
  const renderScrollArea = (scrollHeight: number) => {
    const { container, getScrollContainerRef } = renderGuestbookList({
      status: "ready",
      items,
      hasMore: false,
    });
    const scrollArea = getScrollContainerRef().current;
    assert.exists(scrollArea);
    Object.defineProperties(scrollArea, {
      clientHeight: { value: 480 },
      scrollHeight: { value: scrollHeight },
    });
    act(() => notifyResizeCallbacks.forEach((notify) => notify()));
    return {
      scrollArea,
      queryFade: () =>
        container.querySelector('[data-slot="guestbook-list-fade"]'),
    };
  };

  it("목록이 모두 보이면 아래쪽을 흐리게 하지 않는다", () => {
    const { queryFade } = renderScrollArea(480);

    expect(queryFade()).toBeNull();
  });

  it("아래에 글이 남아 있으면 흐리게 하고 끝까지 스크롤하면 없앤다", () => {
    const { scrollArea, queryFade } = renderScrollArea(900);
    expect(queryFade()).not.toBeNull();

    scrollArea.scrollTop = 420;
    fireEvent.scroll(scrollArea);
    expect(queryFade()).toBeNull();

    scrollArea.scrollTop = 100;
    fireEvent.scroll(scrollArea);
    expect(queryFade()).not.toBeNull();
  });
});
