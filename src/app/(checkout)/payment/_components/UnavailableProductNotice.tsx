import { ROUTES } from "@/domain/route";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/ui/components/ui/empty";

const UnavailableProductNotice = () => (
  <Empty>
    <EmptyHeader>
      <EmptyTitle>주문할 수 없는 상품입니다</EmptyTitle>
      <EmptyDescription>
        판매하지 않는 상품이거나 주소가 올바르지 않을 수 있습니다.
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <LinkButton variant="outline" href={ROUTES.products.root}>
        전체 상품 보기
      </LinkButton>
    </EmptyContent>
  </Empty>
);

export { UnavailableProductNotice };
