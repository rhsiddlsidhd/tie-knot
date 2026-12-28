"use client";

import { definedFields } from "@/lib/defined-fields";
import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/ui/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/ui/components/ui/tabs";
import type { OrderStatus } from "@/domain/order";
import type { ProductCategory } from "@/domain/product-category";
import { ORDER_STATUSES } from "@/domain/order";
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_LABELS,
} from "@/domain/product-category";
import { resolveProductType } from "@/domain/product-type";
import { ROUTES } from "@/domain/route";
import { ORDER_STATUS_TAB_LABELS } from "../_constants/labels";
import { resolveOrderStatusLabel } from "../_utils/orderStatusLabel";

const ALL_VALUE = "ALL";

interface OrderFiltersProps {
  status?: OrderStatus;
  category?: ProductCategory;
}

/**
 * 필터 상태는 URL searchParams가 소유한다 — 선택이 바뀌면 router.push로 URL을 갱신해
 * Server Component가 1페이지를 다시 렌더하고, 목록의 더보기 누적분도 함께 리셋된다.
 */
const OrderFilters = ({ status, category }: OrderFiltersProps) => {
  const router = useRouter();

  const pushFilters = (next: OrderFiltersProps) => {
    const params = new URLSearchParams();
    if (next.status) params.set("status", next.status);
    if (next.category) params.set("category", next.category);

    const query = params.toString();
    router.push(
      query ? `${ROUTES.myOrders.root}?${query}` : ROUTES.myOrders.root,
    );
  };

  // 카테고리를 하나로 좁혔으면 그 카테고리의 구체어를, "전체"면 중립어를 쓴다.
  const statusLabel = (value: OrderStatus) =>
    category
      ? resolveOrderStatusLabel(value, resolveProductType(category))
      : ORDER_STATUS_TAB_LABELS[value];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Tabs
        value={status ?? ALL_VALUE}
        onValueChange={(value) =>
          pushFilters(
            definedFields({
              status: ORDER_STATUSES.find((status) => status === value),
              category,
            }),
          )
        }
      >
        <TabsList>
          <TabsTrigger value={ALL_VALUE}>전체</TabsTrigger>
          {ORDER_STATUSES.map((value) => (
            <TabsTrigger key={value} value={value}>
              {statusLabel(value)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Select
        value={category ?? ALL_VALUE}
        onValueChange={(value) =>
          pushFilters(
            definedFields({
              status,
              category: PRODUCT_CATEGORIES.find(
                (category) => category === value,
              ),
            }),
          )
        }
      >
        <SelectTrigger className="w-40" aria-label="카테고리 필터">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>전체 카테고리</SelectItem>
          {PRODUCT_CATEGORIES.map((value) => (
            <SelectItem key={value} value={value}>
              {PRODUCT_CATEGORY_LABELS[value]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export { OrderFilters };
