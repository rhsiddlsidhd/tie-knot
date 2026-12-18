import { Spinner } from "@/ui/components/ui/spinner";
import { TypographyLarge } from "@/ui/components/atoms/TypographyLarge";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
interface PaymentPendingOverlayProps {
  visible: boolean;
}

const PaymentPendingOverlay = ({ visible }: PaymentPendingOverlayProps) => {
  if (!visible) return null;

  return (
    <div className="bg-background/80 absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-lg backdrop-blur-sm">
      <Spinner />
      <TypographyLarge>결제 진행 중...</TypographyLarge>
      <TypographyMuted>잠시만 기다려주세요.</TypographyMuted>
    </div>
  );
};

export { PaymentPendingOverlay };
