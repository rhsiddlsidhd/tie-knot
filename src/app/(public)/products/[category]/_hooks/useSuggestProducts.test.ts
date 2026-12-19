import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import type { Product } from "@/domain/product";
import { useSuggestProducts } from "./useSuggestProducts";

it("검색어가 포함된 제목을 입력 순서대로 다섯 개까지 추천하고 검색어를 지우면 비운다", () => {
  const data = ["봄", "겨울", "봄날", "새봄", "봄비", "봄꽃", "봄밤"].map(
    (title) => ({ title }),
  ) as Product[];
  const { result, rerender } = renderHook(
    (keyword) => useSuggestProducts({ data, keyword }),
    { initialProps: "봄" },
  );
  expect(result.current.suggestions).toEqual([
    "봄",
    "봄날",
    "새봄",
    "봄비",
    "봄꽃",
  ]);
  rerender("");
  expect(result.current.suggestions).toEqual([]);
});
