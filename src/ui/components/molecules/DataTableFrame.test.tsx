import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DataTableFrame } from "@/ui/components/molecules/DataTableFrame";

const columns = [
  { key: "name", label: "이름", sort: "name", width: 200 },
  { key: "memo", label: "메모", sort: null, width: 120 },
] as const;

describe("DataTableFrame", () => {
  it("열 제목과 넘겨받은 body를 한 표에 표시한다", () => {
    render(
      <DataTableFrame
        columns={columns}
        hasActions={false}
        sortState={null}
        onSort={vi.fn()}
      >
        <tbody aria-label="본문" />
      </DataTableFrame>,
    );

    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["이름", "메모"]);
    expect(screen.getByRole("table")).toContainElement(
      screen.getByLabelText("본문"),
    );
  });

  it("작업이 있으면 마지막에 관리 열을 둔다", () => {
    render(
      <DataTableFrame
        columns={columns}
        hasActions
        sortState={null}
        onSort={vi.fn()}
      >
        <tbody />
      </DataTableFrame>,
    );

    expect(screen.getAllByRole("columnheader").at(-1)).toHaveTextContent(
      "관리",
    );
  });

  it("정렬 방향을 표시하고 정렬 버튼을 누르면 정렬 키를 전달한다", async () => {
    const onSort = vi.fn();
    render(
      <DataTableFrame
        columns={columns}
        hasActions={false}
        sortState={{ key: "name", direction: "asc" }}
        onSort={onSort}
      >
        <tbody />
      </DataTableFrame>,
    );

    expect(screen.getAllByRole("columnheader")[0]).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    await userEvent.click(screen.getByRole("button", { name: "이름 정렬" }));

    expect(onSort).toHaveBeenCalledExactlyOnceWith("name");
  });
});

describe("DataTableFrame의 가로 스크롤", () => {
  let notifyResize = () => {};

  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          notifyResize = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const queryLeftButton = () =>
    screen.queryByRole("button", { name: "왼쪽 열 보기" });
  const queryRightButton = () =>
    screen.queryByRole("button", { name: "오른쪽 열 보기" });

  // jsdom은 너비를 계산하지 않고 스크롤 범위도 제한하지 않으므로 브라우저처럼 동작하는 값을 지정한다.
  const renderScrollArea = ({
    scrollLeft = 0,
    clientWidth = 500,
    scrollWidth = 1200,
  }) => {
    render(
      <DataTableFrame
        columns={columns}
        hasActions={false}
        sortState={null}
        onSort={vi.fn()}
      >
        <tbody />
      </DataTableFrame>,
    );
    const scrollArea = screen.getByRole("table").parentElement;
    if (!scrollArea) throw new Error("표를 감싼 스크롤 영역이 없습니다.");
    const size = { clientWidth, scrollWidth };
    let position = scrollLeft;
    Object.defineProperties(scrollArea, {
      clientWidth: { get: () => size.clientWidth },
      scrollWidth: { get: () => size.scrollWidth },
      scrollLeft: {
        get: () => position,
        set: (value: number) => {
          const maxPosition = size.scrollWidth - size.clientWidth;
          position = Math.min(Math.max(value, 0), maxPosition);
        },
      },
      scrollBy: {
        value: ({ left }: { left: number }) => {
          scrollArea.scrollLeft += left;
        },
      },
    });
    act(() => notifyResize());
    return { scrollArea, size };
  };

  it.each([
    { position: "왼쪽 끝", scrollLeft: 0, hasLeft: false, hasRight: true },
    { position: "가운데", scrollLeft: 300, hasLeft: true, hasRight: true },
    { position: "오른쪽 끝", scrollLeft: 700, hasLeft: true, hasRight: false },
    {
      position: "소수점 오차가 있는 왼쪽 끝",
      scrollLeft: 0.6,
      hasLeft: false,
      hasRight: true,
    },
    {
      position: "소수점 오차가 있는 오른쪽 끝",
      scrollLeft: 699.4,
      hasLeft: true,
      hasRight: false,
    },
  ])(
    "$position이면 가려진 열이 있는 쪽의 버튼만 보여준다",
    ({ scrollLeft, hasLeft, hasRight }) => {
      const { scrollArea } = renderScrollArea({});

      scrollArea.scrollLeft = scrollLeft;
      fireEvent.scroll(scrollArea);

      expect(queryLeftButton() !== null).toBe(hasLeft);
      expect(queryRightButton() !== null).toBe(hasRight);
    },
  );

  it("창이 넓어져 가려진 열이 없어지면 버튼을 보여주지 않는다", () => {
    const { size } = renderScrollArea({});
    expect(queryRightButton()).toBeInTheDocument();

    size.clientWidth = 1200;
    act(() => notifyResize());

    expect(queryLeftButton()).not.toBeInTheDocument();
    expect(queryRightButton()).not.toBeInTheDocument();
  });

  it("버튼을 누르면 보이는 너비의 80%만큼 그쪽으로 이동한다", async () => {
    const { scrollArea } = renderScrollArea({ scrollLeft: 100 });

    await userEvent.click(
      screen.getByRole("button", { name: "오른쪽 열 보기" }),
    );
    expect(scrollArea.scrollLeft).toBe(500);

    await userEvent.click(screen.getByRole("button", { name: "왼쪽 열 보기" }));
    expect(scrollArea.scrollLeft).toBe(100);
  });

  it.each([
    { from: "오른쪽", to: "왼쪽", start: 0, end: 700 },
    { from: "왼쪽", to: "오른쪽", start: 700, end: 0 },
  ])(
    "포커스가 있던 $from 버튼이 사라지면 $to 버튼으로 포커스를 옮긴다",
    ({ from, to, start, end }) => {
      const { scrollArea } = renderScrollArea({ scrollLeft: start });
      screen.getByRole("button", { name: `${from} 열 보기` }).focus();

      // 동작 줄이기 설정에서는 가운데를 거치지 않고 한 번에 반대쪽 끝에 닿는다.
      scrollArea.scrollLeft = end;
      fireEvent.scroll(scrollArea);

      expect(
        screen.getByRole("button", { name: `${to} 열 보기` }),
      ).toHaveFocus();
    },
  );

  it("포커스가 다른 곳에 있으면 버튼이 사라져도 옮기지 않는다", () => {
    const { scrollArea } = renderScrollArea({});
    const sortButton = screen.getByRole("button", { name: "이름 정렬" });
    sortButton.focus();

    scrollArea.scrollLeft = 700;
    fireEvent.scroll(scrollArea);

    expect(queryRightButton()).not.toBeInTheDocument();
    expect(sortButton).toHaveFocus();
  });
});
