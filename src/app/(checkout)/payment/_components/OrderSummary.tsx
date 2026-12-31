import { AppImage } from "@/ui/components/atoms/AppImage";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/ui/components/ui/card";
import { TypographyH3 } from "@/ui/components/atoms/TypographyH3";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { TypographySmall } from "@/ui/components/atoms/TypographySmall";
import { DELIVERY_FEE, formatPriceWithComma } from "@/domain/price";
import type { CheckoutSummary, ResumePayment } from "@/domain/checkout";
import { MOBILE_WEDDING_INVITATION_SUB_CATEGORY } from "@/domain/product-category";
import { resolveProductNotices, type ProductType } from "@/domain/product-type";

const PRODUCT_TYPE_DESCRIPTIONS: Record<ProductType, string> = {
  digital: "디지털 상품",
  physical: "배송 상품",
};

interface OrderSummaryProps {
  // 옵션은 옵션을 팔던 때의 미결제 주문을 다시 결제할 때만 있다.
  order: CheckoutSummary &
    Partial<Pick<ResumePayment, "optionsTotalPrice" | "selectedFeatures">>;
}

const OrderSummary = ({ order }: OrderSummaryProps) => {
  const {
    productType,
    subCategory,
    title,
    thumbnail,
    originalPrice,
    discountedPrice,
    discountAmount,
    optionsTotalPrice = 0,
    finalPrice,
    selectedFeatures = [],
    quantity,
  } = order;

  const isMobileInvitation =
    subCategory === MOBILE_WEDDING_INVITATION_SUB_CATEGORY;
  const notices = resolveProductNotices({ productType, subCategory });
  const total = finalPrice + DELIVERY_FEE;
  return (
    <div className="lg:sticky lg:top-24">
      <Card className="border-border">
        <CardHeader>
          <CardTitle>주문 내역</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <div className="bg-muted relative h-24 w-20 shrink-0 overflow-hidden rounded-lg">
              <AppImage src={thumbnail} sizes="80px" />
            </div>
            <div className="min-w-0 flex-1">
              <TypographyH3 className="mb-1 truncate font-medium">
                {title}
              </TypographyH3>
              <TypographyMuted>
                {isMobileInvitation
                  ? "모바일 초대장"
                  : PRODUCT_TYPE_DESCRIPTIONS[productType]}
              </TypographyMuted>
              <TypographyMuted className="text-foreground mt-2 font-semibold">
                {formatPriceWithComma(discountedPrice)}원
              </TypographyMuted>
            </div>
          </div>

          {selectedFeatures.length > 0 && (
            <div className="space-y-1">
              <TypographySmall className="font-medium">
                선택 옵션:
              </TypographySmall>
              {selectedFeatures.map((option) => (
                <div
                  key={option.featureId}
                  className="flex justify-between text-xs"
                >
                  <span className="text-muted-foreground ml-2">
                    - {option.label}
                  </span>
                  <span className="text-foreground">
                    +{formatPriceWithComma(option.price)}원
                  </span>
                </div>
              ))}
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-muted-foreground">옵션 총액</span>
                <span className="text-foreground">
                  +{formatPriceWithComma(optionsTotalPrice)}원
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">수량</span>
            <span className="text-foreground">{quantity}개</span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">상품 원가</span>
              <span className="text-foreground">
                {formatPriceWithComma(originalPrice)}원
              </span>
            </div>

            {discountAmount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">할인</span>
                <span className="text-destructive">
                  -{formatPriceWithComma(discountAmount)}원
                </span>
              </div>
            )}

            {discountAmount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">할인 적용가</span>
                <span className="text-foreground font-medium">
                  {formatPriceWithComma(discountedPrice)}원
                </span>
              </div>
            )}

            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">배송비</span>
              <span className="text-foreground">
                {DELIVERY_FEE === 0 ? "무료" : `${DELIVERY_FEE}원`}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-foreground text-lg font-semibold">
              총 결제금액
            </span>
            <span className="text-primary text-2xl font-bold">
              {formatPriceWithComma(total)}원
            </span>
          </div>
        </CardContent>

        <CardFooter className="bg-muted/50 flex-col items-start gap-3">
          {notices.map((notice) => (
            <div key={notice} className="flex items-start gap-2">
              <div className="bg-muted-foreground mt-2 h-1.5 w-1.5 shrink-0 rounded-full" />
              <TypographyMuted className="leading-relaxed">
                {notice}
              </TypographyMuted>
            </div>
          ))}
        </CardFooter>
      </Card>
    </div>
  );
};

export { OrderSummary };
