import { Suspense } from "react";
import { Card, CardContent } from "@/ui/components/ui/card";
import { PaymentResult } from "./_components/PaymentResult";
import { PaymentVerificationStatus } from "./_components/PaymentVerificationStatus";

export default function PaymentResultPage() {
  return (
    <div className="flex min-h-[60vh] items-center">
      <Card className="mx-auto w-full max-w-lg">
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <Suspense
            fallback={<PaymentVerificationStatus errorMessage={null} />}
          >
            <PaymentResult />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
