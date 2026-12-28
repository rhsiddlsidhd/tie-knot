import { Edit } from "lucide-react";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { Alert, AlertDescription } from "@/ui/components/ui/alert";
import { ROUTES } from "@/domain/route";

interface PendingCoupleInfoBannerProps {
  orderId: string;
}

const PendingCoupleInfoBanner = ({ orderId }: PendingCoupleInfoBannerProps) => {
  return (
    <div className="flex items-center justify-between gap-4">
      <Alert variant="warning">
        <AlertDescription>
          <p>
            청첩장 정보가 아직 입력되지 않았어요. 정보를 입력하면 바로 확인할 수
            있어요.
          </p>
        </AlertDescription>
      </Alert>
      <LinkButton
        size="lg"
        variant="outline"
        href={ROUTES.myOrders.mobileInvitation(orderId)}
      >
        <Edit className="mr-1 h-4 w-4" />
        정보 입력하기
      </LinkButton>
    </div>
  );
};

export { PendingCoupleInfoBanner };
