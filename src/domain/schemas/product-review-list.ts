import * as z from "zod";
import { REVIEW_SORT_KEYS } from "@/domain/review";

// URL searchParams는 "값 없음"을 빈 문자열로도 표현한다(`?sort=`) — 빈 값은 필터
// 해제와 같은 의미이므로 스키마 진입 전에 undefined로 정규화해 서비스가 조건 유무만 보게 한다.
const emptyToUndefined = (value: unknown) =>
  value === "" || value === null ? undefined : value;

const productReviewListQuerySchema = z.object({
  sort: z.preprocess(emptyToUndefined, z.enum(REVIEW_SORT_KEYS).optional()),
  cursor: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  // 상세 화면의 더보기 링크가 쓰는 이름이다. API로 옮기면 함께 지운다.
  reviewCursor: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
});

type ProductReviewListQuery = z.infer<typeof productReviewListQuerySchema>;

export { productReviewListQuerySchema, type ProductReviewListQuery };
