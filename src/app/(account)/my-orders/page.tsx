export const dynamic = "force-dynamic";

import { definedFields } from "@/lib/defined-fields";
import { verifySession } from "@/server/data/auth";
import { getOrdersPageForUser } from "@/server/data/order";
import { orderListRequestSchema } from "@/domain/schemas/order-list";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { OrderFilters } from "./_components/OrderFilters";
import { OrderList } from "./_components/OrderList";

// 필터는 URL이 소유하므로 어떤 입력이 와도 throw하지 않는다 — 유효하지 않은 값은
// "필터 없음"으로 떨어뜨린다(더보기 route handler는 같은 스키마로 400을 낸다).
const resolveFilters = (
  searchParams: Record<string, string | string[] | undefined>,
) => {
  const parsed = validateAndFlatten(orderListRequestSchema, {
    status:
      typeof searchParams.status === "string" ? searchParams.status : null,
    category:
      typeof searchParams.category === "string" ? searchParams.category : null,
    cursor: null,
  });

  return parsed.success ? parsed.data : {};
};

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  const session = await verifySession();

  const { status, category } = resolveFilters(await searchParams);
  const filters = definedFields({ status, category });
  const firstPage = await getOrdersPageForUser({
    userId: session.userId,
    ...filters,
  });

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <TypographyH1 className="mb-2 text-left text-3xl font-bold">
          주문 목록
        </TypographyH1>
        <TypographyMuted>
          구매한 템플릿과 주문 상태를 확인합니다.
        </TypographyMuted>
      </div>

      <OrderFilters {...filters} />

      <OrderList firstPage={firstPage} {...filters} />
    </div>
  );
};

export default Page;
