import "server-only";
import { expect, it } from "vitest";
import { ReviewModel } from "./review";

it.each([0, 6])("평점이 %i점이면 1~5점 범위를 벗어나 거부한다", (rating) => {
  const review = new ReviewModel({ rating });
  expect(review.validateSync("rating")?.errors.rating).toBeDefined();
});
