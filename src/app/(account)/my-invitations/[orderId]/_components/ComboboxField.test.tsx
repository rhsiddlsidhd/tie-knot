import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ComboboxField } from "./ComboboxField";

const options = [
  { value: "seoul", label: "서울" },
  { value: "seoul-station", label: "서울역" },
  { value: "busan", label: "부산" },
  { value: "gangnam", label: "강남" },
];

describe("ComboboxField", () => {
  it("defaultValue에 해당하는 라벨을 입력값으로 보여준다", () => {
    render(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={options}
        defaultValue="busan"
      >
        지하철역
      </ComboboxField>,
    );

    expect(screen.getByDisplayValue("부산")).toBeInTheDocument();
  });

  it("저장된 값의 후보 목록이 늦게 도착하면 라벨을 보여주고 값을 유지한다", () => {
    const { container, rerender } = render(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={[]}
        defaultValue="busan"
      >
        지하철역
      </ComboboxField>,
    );

    rerender(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={options}
        defaultValue="busan"
      >
        지하철역
      </ComboboxField>,
    );

    expect(screen.getByPlaceholderText("역을 검색하세요")).toHaveValue("부산");
    expect(container.querySelector('input[type="hidden"]')).toHaveValue(
      "busan",
    );
  });

  it("사용자가 입력을 고친 뒤 후보 목록이 도착해도 입력한 글자를 덮어쓰지 않는다", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={[]}
        defaultValue="busan"
      >
        지하철역
      </ComboboxField>,
    );
    const input = screen.getByPlaceholderText("역을 검색하세요");
    await user.type(input, "서");

    rerender(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={options}
        defaultValue="busan"
      >
        지하철역
      </ComboboxField>,
    );

    expect(input).toHaveValue("서");
  });

  it("사용자가 입력을 모두 지운 뒤 후보 목록이 도착해도 빈칸을 유지한다", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={[]}
        defaultValue="busan"
      >
        지하철역
      </ComboboxField>,
    );
    const input = screen.getByPlaceholderText("역을 검색하세요");
    await user.type(input, "서");
    await user.clear(input);

    rerender(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={options}
        defaultValue="busan"
      >
        지하철역
      </ComboboxField>,
    );

    expect(input).toHaveValue("");
  });

  it("입력 전에 저장된 값이 바뀌면 라벨과 제출 값이 함께 바뀐다", () => {
    const { container, rerender } = render(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={options}
        defaultValue="gangnam"
      >
        지하철역
      </ComboboxField>,
    );

    rerender(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={options}
        defaultValue="busan"
      >
        지하철역
      </ComboboxField>,
    );

    expect(screen.getByPlaceholderText("역을 검색하세요")).toHaveValue("부산");
    expect(container.querySelector('input[type="hidden"]')).toHaveValue(
      "busan",
    );
  });

  it("입력 전에 저장된 값이 없어지면 라벨과 제출 값이 함께 빈다", () => {
    const { container, rerender } = render(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={options}
        defaultValue="gangnam"
      >
        지하철역
      </ComboboxField>,
    );

    rerender(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={options}
      >
        지하철역
      </ComboboxField>,
    );

    expect(screen.getByPlaceholderText("역을 검색하세요")).toHaveValue("");
    expect(container.querySelector('input[type="hidden"]')).toHaveValue("");
  });

  it("사용자가 다른 역을 고른 뒤 저장된 값이 바뀌어도 고른 라벨과 제출 값을 유지한다", async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={options}
        defaultValue="gangnam"
      >
        지하철역
      </ComboboxField>,
    );
    const input = screen.getByPlaceholderText("역을 검색하세요");
    await user.clear(input);
    await user.type(input, "서울");
    await user.click(await screen.findByText("서울역"));

    rerender(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={options}
        defaultValue="busan"
      >
        지하철역
      </ComboboxField>,
    );

    expect(input).toHaveValue("서울역");
    expect(container.querySelector('input[type="hidden"]')).toHaveValue(
      "seoul-station",
    );
  });

  it("입력값에 매칭되는 후보를 선택하면 hidden input에 value가 확정된다", async () => {
    const user = userEvent.setup();
    render(
      <ComboboxField
        id="station"
        name="station"
        placeholder="역을 검색하세요"
        options={options}
      >
        지하철역
      </ComboboxField>,
    );

    const input = screen.getByPlaceholderText("역을 검색하세요");
    await user.type(input, "서울");
    await user.click(await screen.findByText("서울역"));

    const hiddenInput = document.querySelector(
      'input[type="hidden"][name="station"]',
    ) as HTMLInputElement;
    expect(hiddenInput.value).toBe("seoul-station");
  });
});
