import { expect, it } from "vitest";
import { getBankOptions } from "./get-bank-options";

it("은행 코드와 한국어 이름을 선택값과 라벨로 연결한다", () => {
  expect(getBankOptions([{ bank: "004", name: { ko: "국민은행" } }])).toEqual([
    { value: "004", label: "국민은행" },
  ]);
});

it("조회 중에는 빈 선택 목록을 반환한다", () => {
  expect(getBankOptions(undefined)).toEqual([]);
});
