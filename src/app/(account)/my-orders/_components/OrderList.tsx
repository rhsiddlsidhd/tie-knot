"use client";

import useSWRInfinite from "swr/infinite";
import { Inbox } from "lucide-react";
import { Button } from "@/ui/components/ui/button";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/ui/components/ui/empty";
import { fetcher } from "@/client/fetcher";
import type { ErrorPayload } from "@/domain/error";
import type { UserOrderList, OrderStatus } from "@/domain/order";
import type { ProductCategory } from "@/domain/product-category";
import { ROUTES } from "@/domain/route";
import { INVITATION_CATEGORY } from "@/domain/product-category";
import { OrderCard } from "./OrderCard";

interface OrderListProps {
  initialList: UserOrderList;
  status?: OrderStatus;
  category?: ProductCategory;
}

const buildKey = ({
  status,
  category,
  cursor,
}: {
  status?: OrderStatus;
  category?: ProductCategory;
  cursor?: string;
}) => {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (category) params.set("category", category);
  if (cursor) params.set("cursor", cursor);

  const query = params.toString();
  return query ? `/api/orders?${query}` : "/api/orders";
};

const OrderList = ({ initialList, ...filters }: OrderListProps) => {
  const { data, error, size, setSize, isValidating, mutate } =
    useSWRInfinite<UserOrderList>(
      (pageIndex, previousList: UserOrderList | null) => {
        if (pageIndex === 0) return buildKey(filters);
        if (!previousList?.nextCursor) return null;
        return buildKey({ ...filters, cursor: previousList.nextCursor });
      },
      fetcher,
      {
        fallbackData: [initialList],
        revalidateFirstPage: false,
        revalidateOnMount: false,
      },
    );

  const lists = data ?? [initialList];
  const orders = lists.flatMap((list) => list.items);
  const hasMore = Boolean(lists.at(-1)?.nextCursor);
  const isFiltered = Boolean(filters.status || filters.category);

  if (orders.length === 0) {
    return (
      <Empty className="border-border rounded-lg border-2 border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="size-16 rounded-full">
            <Inbox className="text-muted-foreground size-8" />
          </EmptyMedia>
          <EmptyTitle className="text-xl">
            {isFiltered
              ? "조건에 맞는 주문이 없습니다."
              : "주문 내역이 없습니다."}
          </EmptyTitle>
          <EmptyDescription>
            {isFiltered
              ? "다른 상태나 카테고리를 선택해보세요."
              : "아직 주문한 상품이 없어요. 상품을 구경하고 첫 주문을 해보세요."}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          {isFiltered ? (
            <LinkButton variant="outline" href={ROUTES.myOrders.root}>
              필터 초기화
            </LinkButton>
          ) : (
            <LinkButton href={ROUTES.products.byCategory(INVITATION_CATEGORY)}>
              청첩장 보러가기
            </LinkButton>
          )}
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <OrderCard
          key={order.id}
          order={order}
          onOrderChanged={() => mutate()}
        />
      ))}

      {error && (
        <TypographyMuted className="text-destructive text-center">
          {(error as ErrorPayload).message}
        </TypographyMuted>
      )}

      {hasMore && (
        <Button
          className="w-full"
          variant="outline"
          disabled={isValidating}
          onClick={() => setSize(size + 1)}
        >
          {isValidating ? "불러오는 중..." : "더보기"}
        </Button>
      )}
    </div>
  );
};

export { OrderList };
