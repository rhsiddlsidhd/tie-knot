import type { Discount } from "@/domain/product";
import { DISCOUNT_TYPE } from "@/domain/product";

const DELIVERY_FEE = 0;

const formatPriceWithComma = (value: number): string => {
  // Stryker disable next-line ConditionalExpression: (0).toLocaleString()도 "0"이라 이 분기는 결과에 영향 없는 equivalent mutant
  if (value === 0) return "0";

  return value.toLocaleString();
};

const calculatePrice = (price: number, discount: Discount) => {
  // Stryker disable next-line EqualityOperator: value===0일 때 rate/amount 어느 분기를 타도 결과가 price로 동일해 <=/< 차이가 관측 안 되는 equivalent mutant
  if (!discount || discount.value <= 0) return price;

  if (discount.discountType === DISCOUNT_TYPE.RATE) {
    // 0.3 이면 30% 할인이므로: price * (1 - 0.3)
    // 10000 * (1 - 0.8)은 1999.9999…가 되므로, 소수 계산 오차를 먼저 없앤 뒤 내림한다.
    return Math.floor(Number((price * (1 - discount.value)).toFixed(6)));
  } else if (discount.discountType === DISCOUNT_TYPE.AMOUNT) {
    // 정액 할인은 그대로 차감
    return Math.max(0, price - discount.value);
  }

  return price;
};

const formatDiscountLabel = (
  discount: Discount,
  { rateSuffix = "" }: { rateSuffix?: string } = {},
): string => {
  if (discount.discountType === DISCOUNT_TYPE.RATE) {
    return `${Math.round(discount.value * 100)}%${rateSuffix}`;
  }

  return `${discount.value.toLocaleString()}원 할인`;
};

export {
  DELIVERY_FEE,
  formatPriceWithComma,
  calculatePrice,
  formatDiscountLabel,
};
