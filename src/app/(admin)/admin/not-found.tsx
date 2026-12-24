import { ROUTES } from "@/domain/route";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/ui/components/ui/empty";

const NotFound = () => (
  <Empty>
    <EmptyHeader>
      <EmptyTitle>
        <h1>요청한 항목을 찾을 수 없습니다</h1>
      </EmptyTitle>
      <EmptyDescription>
        삭제되었거나 주소가 올바르지 않을 수 있습니다.
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <LinkButton variant="outline" href={ROUTES.admin.dashboard}>
        대시보드로 이동
      </LinkButton>
    </EmptyContent>
  </Empty>
);

export default NotFound;
