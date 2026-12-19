import {
  assert,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GuestbookDemoProvider } from "@/client/context/guestbook-demo/GuestbookDemoProvider";
import { initialGuestbookDemoState } from "@/client/context/guestbook-demo/reducer";
import {
  createAppStore,
  type AppStoreApi,
} from "@/client/stores/create-app-store";
import { StoreProvider } from "@/client/stores/StoreProvider";
import { DemoGuestbookSection } from "./DemoGuestbookSection";

// jsdom-polyfill.ts의 IntersectionObserverMock은 콜백을 저장하지 않는 no-op이라
// 교차 발생을 재현할 수 없다 — 이 파일에서만 콜백을 캡처하는 mock으로 교체한다
// (GuestbookSection.integration.test.tsx와 동일한 패턴).
type IntersectionEntries = Pick<IntersectionObserverEntry, "isIntersecting">[];
type IntersectionCallback = (entries: IntersectionEntries) => void;
let latestIntersectionCallback: IntersectionCallback | null = null;
let observedCount = 0;
let isObserving = false;

class CapturingIntersectionObserverMock {
  constructor(callback: IntersectionCallback) {
    latestIntersectionCallback = callback;
  }
  observe() {
    observedCount += 1;
    isObserving = true;
  }
  unobserve() {}
  disconnect() {
    isObserving = false;
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

const intersect = async (
  entries: IntersectionEntries = [{ isIntersecting: true }],
) => {
  const callback = latestIntersectionCallback;
  assert.exists(callback);
  await act(async () => {
    callback(entries);
  });
};

let testStore: AppStoreApi;

const renderDemoSection = () =>
  render(
    <StoreProvider store={testStore}>
      <GuestbookDemoProvider initialValue={initialGuestbookDemoState}>
        <DemoGuestbookSection />
      </GuestbookDemoProvider>
    </StoreProvider>,
  );

beforeEach(() => {
  latestIntersectionCallback = null;
  observedCount = 0;
  isObserving = false;
  vi.stubGlobal("IntersectionObserver", CapturingIntersectionObserverMock);
  testStore = createAppStore();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("DemoGuestbookSection", () => {
  it("교차 관찰 결과가 비어 있으면 다음 페이지를 표시하지 않는다", async () => {
    renderDemoSection();
    await intersect([]);
    expect(screen.getAllByRole("listitem")).toHaveLength(10);
  });

  it("첫 페이지(10개) 목데이터를 렌더링한다", () => {
    renderDemoSection();

    expect(screen.getByText("박서준")).toBeInTheDocument();
    expect(screen.getByText("한지민")).toBeInTheDocument();
    expect(screen.queryByText("오세훈")).not.toBeInTheDocument();
  });

  it("교차 관찰 시 다음 목 페이지를 이어붙인다", async () => {
    renderDemoSection();
    expect(screen.getByText("박서준")).toBeInTheDocument();

    await intersect();

    expect(screen.getByText("박서준")).toBeInTheDocument();
    expect(screen.getByText("오세훈")).toBeInTheDocument();
    expect(screen.queryByText("송민준")).not.toBeInTheDocument();
  });

  it("마지막 페이지 이후에는 추가 로드를 중단한다", async () => {
    renderDemoSection();
    expect(isObserving).toBe(true);

    await intersect(); // 1페이지 → 2페이지(20개)
    await intersect(); // 2페이지 → 3페이지(24개, 전체)

    expect(screen.getByText("유채원")).toBeInTheDocument();
    // hasMore가 true로 유지되는 동안(1→2페이지)은 같은 sentinel을 계속 관찰하므로
    // observer가 재생성되지 않는다 — 전체(24개)를 다 불러와 hasMore가 false로
    // 바뀐 뒤에야 관찰을 끝내고, 그 이상 observer가 새로 생기지 않는다.
    expect(observedCount).toBe(1);
    expect(isObserving).toBe(false);
    expect(screen.getAllByRole("listitem")).toHaveLength(24);
  });

  it("작성하기 버튼은 데모 publicKey로 모달을 연다", async () => {
    renderDemoSection();

    await userEvent.click(
      screen.getByRole("button", { name: "방명록 작성하기" }),
    );

    const modalState = testStore.getState();
    expect(modalState.guestbookModalIsOpen).toBe(true);
    expect(modalState.guestbookModalType).toBe("WRITE_GUESTBOOK");
    expect(modalState.payload).toEqual({ publicKey: "sample" });
  });

  it("삭제 버튼은 항목 id와 데모 publicKey를 함께 담아 모달을 연다", async () => {
    renderDemoSection();

    const firstItem = screen.getByText("박서준").closest("li");
    if (!firstItem) throw new Error("첫 방명록 항목을 찾지 못했습니다");
    await userEvent.click(within(firstItem).getByRole("button"));

    const modalState = testStore.getState();
    expect(modalState.guestbookModalIsOpen).toBe(true);
    expect(modalState.guestbookModalType).toBe("DELETE_GUESTBOOK");
    expect(modalState.payload).toMatchObject({
      id: "demo-24",
      publicKey: "sample",
    });
  });

  it("실제 guestbook API를 호출하지 않는다", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    renderDemoSection();
    await intersect();
    await intersect();

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
