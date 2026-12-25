import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ApiResponse } from "@/domain/error";
import { DataTableCell } from "@/ui/components/molecules/DataTableCell";

const toastMocks = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast: toastMocks }));

const row = {
  id: "a b/1",
  title: "봄빛 청첩장",
  description: "꽃 무늬 카드",
  thumbnail: "/product.jpg",
  price: 12000,
  createdAt: "2026-09-01T00:00:00.000Z",
  rating: 4,
  status: "active",
  isActive: false,
  isPremium: true,
  isFeatured: false,
  attached: false,
  memo: null,
};
type Row = typeof row;
type CellProps = ComponentProps<typeof DataTableCell<Row>>;

const buildCell = ({
  item = row,
  label = "열 이름",
  onChanged = vi.fn(),
  ...props
}: Pick<CellProps, "fieldKey" | "cell"> & Partial<CellProps>) => (
  <table>
    <tbody>
      <tr>
        <DataTableCell<Row>
          item={item}
          label={label}
          onChanged={onChanged}
          {...props}
        />
      </tr>
    </tbody>
  </table>
);

describe("DataTableCell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each<[string, Pick<CellProps, "fieldKey" | "cell">, string]>([
    [
      "text는 값을 그대로",
      { fieldKey: "title", cell: { type: "text" } },
      "봄빛 청첩장",
    ],
    [
      "currency는 원 단위 금액으로",
      { fieldKey: "price", cell: { type: "currency" } },
      "12,000원",
    ],
    [
      "date는 한국 날짜로",
      { fieldKey: "createdAt", cell: { type: "date" } },
      "2026.9.1",
    ],
  ])("%s 표시한다", (_name, props, expected) => {
    render(buildCell(props));

    expect(screen.getByRole("cell", { name: expected })).toBeVisible();
  });

  it("rating은 값을 별점으로 표시한다", () => {
    render(buildCell({ fieldKey: "rating", cell: { type: "rating", max: 5 } }));

    expect(screen.getByLabelText("평점 4점")).toBeVisible();
  });

  it("값이 없으면 셀을 비워 둔다", () => {
    render(buildCell({ fieldKey: "memo", cell: { type: "text" } }));

    expect(screen.getByRole("cell")).toBeEmptyDOMElement();
  });

  it("status는 값에 맞는 라벨을 배지로 표시하고 variants에 없으면 outline을 쓴다", () => {
    render(
      buildCell({
        fieldKey: "status",
        cell: {
          type: "status",
          labels: { active: "판매중" },
          variants: { inactive: "destructive" },
        },
      }),
    );

    const badge = screen.getByText("판매중");
    expect(badge).toHaveAttribute("data-slot", "badge");
    expect(badge).toHaveAttribute("data-variant", "outline");
  });

  it("status에 variants가 있으면 값에 맞는 배지 모양을 쓴다", () => {
    render(
      buildCell({
        fieldKey: "status",
        cell: {
          type: "status",
          labels: { active: "판매중" },
          variants: { active: "destructive" },
        },
      }),
    );

    expect(screen.getByText("판매중")).toHaveAttribute(
      "data-variant",
      "destructive",
    );
  });

  it("status 라벨에 없는 값은 원래 값을 그대로 표시한다", () => {
    render(
      buildCell({
        fieldKey: "status",
        cell: { type: "status", labels: { inactive: "비활성" } },
      }),
    );

    expect(screen.getByRole("cell", { name: "active" })).toBeVisible();
  });

  it("status는 불리언 값을 문자열 키로 찾아 표시한다", () => {
    render(
      buildCell({
        fieldKey: "isActive",
        cell: {
          type: "status",
          labels: { true: "등록 가능", false: "등록 중단" },
        },
      }),
    );

    expect(screen.getByRole("cell", { name: "등록 중단" })).toBeVisible();
  });

  it("link는 href의 {id}를 인코딩한 행 id로 바꾼 링크로 값을 표시한다", () => {
    render(
      buildCell({
        fieldKey: "title",
        cell: { type: "link", href: "/items/{id}/edit" },
      }),
    );

    expect(screen.getByRole("link", { name: "봄빛 청첩장" })).toHaveAttribute(
      "href",
      "/items/a%20b%2F1/edit",
    );
  });

  it("link에 secondaryKey가 있으면 같은 행의 다른 필드를 링크 밖 아래 줄에 표시한다", () => {
    render(
      buildCell({
        fieldKey: "title",
        cell: {
          type: "link",
          href: "/items/{id}",
          secondaryKey: "description",
        },
      }),
    );

    const description = screen.getByText("꽃 무늬 카드");
    expect(description).toHaveClass("text-muted-foreground");
    expect(description.closest("a")).toBeNull();
    expect(screen.getByRole("link", { name: "봄빛 청첩장" })).toBeVisible();
  });

  it("image는 altKey 필드 값을 대체 텍스트로 쓴 썸네일을 표시한다", () => {
    render(
      buildCell({
        fieldKey: "thumbnail",
        cell: { type: "image", altKey: "title" },
      }),
    );

    const image = screen.getByRole("img", { name: "봄빛 청첩장" });
    expect(decodeURIComponent(image.getAttribute("src") ?? "")).toContain(
      "/product.jpg",
    );
  });

  it("badges는 값이 true인 불리언 필드의 라벨만 표시한다", () => {
    render(
      buildCell({
        fieldKey: "isPremium",
        cell: {
          type: "badges",
          items: [
            { key: "isPremium", label: "프리미엄" },
            { key: "isFeatured", label: "추천" },
          ],
        },
      }),
    );

    expect(screen.getByText("프리미엄")).toBeVisible();
    expect(screen.queryByText("추천")).not.toBeInTheDocument();
  });

  describe("값을 바로 바꾸는 셀", () => {
    type InlineAction<V> = (
      id: string,
      value: V,
    ) => Promise<ApiResponse<{ message: string }>>;

    const success: ApiResponse<{ message: string }> = {
      success: true,
      data: { message: "변경했습니다." },
    };
    const failure: ApiResponse<{ message: string }> = {
      success: false,
      error: { status: 403, message: "권한이 없습니다." },
    };

    const buildSelectCell = (action: InlineAction<string>, item = row) =>
      buildCell({
        item,
        label: "판매 상태",
        fieldKey: "status",
        cell: {
          type: "select",
          options: [
            { value: "active", label: "판매중" },
            { value: "inactive", label: "비활성" },
          ],
          action,
        },
      });

    const buildToggleCell = (
      action: InlineAction<boolean>,
      props: Partial<CellProps> = {},
    ) =>
      buildCell({
        fieldKey: "attached",
        cell: { type: "toggle", label: "연결 여부", action },
        ...props,
      });

    const deferred = () => {
      let resolve!: (value: ApiResponse<{ message: string }>) => void;
      let reject!: (error: unknown) => void;
      const promise = new Promise<ApiResponse<{ message: string }>>(
        (resolvePromise, rejectPromise) => {
          resolve = resolvePromise;
          reject = rejectPromise;
        },
      );
      return { promise, resolve, reject };
    };

    it("서버 값을 표시하고, 요청 중에는 고른 값을 보여주며 입력을 막는다", async () => {
      const request = deferred();
      const action = vi.fn().mockReturnValue(request.promise);
      const user = userEvent.setup();
      render(buildSelectCell(action));

      const select = screen.getByRole("combobox", { name: "판매 상태" });
      expect(select).toHaveTextContent("판매중");

      await user.click(select);
      await user.click(await screen.findByRole("option", { name: "비활성" }));

      expect(action).toHaveBeenCalledExactlyOnceWith("a b/1", "inactive");
      expect(select).toHaveTextContent("비활성");
      expect(select).toBeDisabled();

      await act(async () => request.resolve(success));
    });

    it("성공하면 메시지를 알리고 onChanged를 호출한다", async () => {
      const action = vi.fn().mockResolvedValue(success);
      const onChanged = vi.fn();
      const user = userEvent.setup();
      render(buildToggleCell(action, { onChanged }));

      await user.click(screen.getByRole("checkbox", { name: "연결 여부" }));

      await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
      expect(action).toHaveBeenCalledExactlyOnceWith("a b/1", true);
      expect(toastMocks.success).toHaveBeenCalledWith("변경했습니다.");
    });

    it("실패 응답이면 오류를 알리고 서버 값으로 돌아간다", async () => {
      const action = vi.fn().mockResolvedValue(failure);
      const onChanged = vi.fn();
      const user = userEvent.setup();
      render(buildToggleCell(action, { onChanged }));
      const checkbox = screen.getByRole("checkbox", { name: "연결 여부" });

      await user.click(checkbox);

      await waitFor(() =>
        expect(toastMocks.error).toHaveBeenCalledWith("권한이 없습니다."),
      );
      await waitFor(() => expect(checkbox).not.toBeChecked());
      expect(checkbox).toBeEnabled();
      expect(onChanged).not.toHaveBeenCalled();
    });

    it("요청이 예외로 끝나면 일반 오류를 알리고 서버 값으로 돌아간다", async () => {
      const request = deferred();
      const action = vi.fn().mockReturnValue(request.promise);
      const user = userEvent.setup();
      render(buildSelectCell(action));
      const select = screen.getByRole("combobox", { name: "판매 상태" });

      await user.click(select);
      await user.click(await screen.findByRole("option", { name: "비활성" }));
      await act(async () => request.reject(new Error("network")));

      await waitFor(() =>
        expect(toastMocks.error).toHaveBeenCalledWith(
          "작업을 완료하지 못했습니다. 다시 시도해주세요.",
        ),
      );
      expect(select).toHaveTextContent("판매중");
      expect(select).toBeEnabled();
    });

    it("select는 새 서버 값을 받으면 그 값을 표시한다", () => {
      const { rerender } = render(buildSelectCell(vi.fn()));

      rerender(buildSelectCell(vi.fn(), { ...row, status: "inactive" }));

      expect(
        screen.getByRole("combobox", { name: "판매 상태" }),
      ).toHaveTextContent("비활성");
    });

    it("toggle은 새 서버 값을 받으면 그 값을 표시한다", () => {
      const { rerender } = render(buildToggleCell(vi.fn()));

      rerender(buildToggleCell(vi.fn(), { item: { ...row, attached: true } }));

      expect(screen.getByRole("checkbox", { name: "연결 여부" })).toBeChecked();
    });

    it("select에 labelKey가 있으면 행 값을 앞에 붙여 선택 상자 이름을 짓는다", () => {
      render(
        buildCell({
          label: "판매 상태",
          fieldKey: "status",
          cell: {
            type: "select",
            options: [{ value: "active", label: "판매중" }],
            labelKey: "title",
            action: vi.fn(),
          },
        }),
      );

      expect(
        screen.getByRole("combobox", { name: "봄빛 청첩장 판매 상태" }),
      ).toBeVisible();
    });

    it("toggle에 labelKey가 있으면 행 값을 앞에 붙여 체크박스 이름을 짓는다", () => {
      render(
        buildCell({
          fieldKey: "attached",
          cell: {
            type: "toggle",
            label: "연결",
            labelKey: "title",
            action: vi.fn(),
          },
        }),
      );

      expect(
        screen.getByRole("checkbox", { name: "봄빛 청첩장 연결" }),
      ).toBeVisible();
    });
  });
});
