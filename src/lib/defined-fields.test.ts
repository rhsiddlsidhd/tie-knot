import { expect, it } from "vitest";
import { definedFields } from "./defined-fields";

it("undefined인 키만 생략하고 null과 빈 값은 그대로 보존한다", () => {
  const input = {
    absent: undefined,
    empty: "",
    count: 0,
    active: false,
    review: null,
  };
  expect(definedFields(input)).toStrictEqual({
    empty: "",
    count: 0,
    active: false,
    review: null,
  });
  expect(input).toHaveProperty("absent");
});
