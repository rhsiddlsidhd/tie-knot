import { expect, it } from "vitest";
import * as z from "zod";
import "./config";

it("기본 검증 오류를 한국어로 표시한다", () => {
  expect(z.string().safeParse(1).error?.issues[0]?.message).toContain(
    "잘못된 입력",
  );
});
