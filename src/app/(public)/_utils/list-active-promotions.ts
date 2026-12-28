import { PROMOTIONS, type Promotion } from "../_constants/promotions";

// endsAt이 되는 순간부터 숨긴다. endsAt이 null이면 기한 없이 보여준다.
const listActivePromotions = (now: Date): Promotion[] =>
  PROMOTIONS.filter(({ endsAt }) => endsAt === null || now < endsAt);

export { listActivePromotions };
