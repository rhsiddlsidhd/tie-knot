import { Card, CardContent } from "@/ui/components/ui/card";
import { PaymentResult } from "./_components/PaymentResult";

export default async function PaymentResultPage({
  searchParams,
}: {
  searchParams: Promise<{ paymentId?: string }>;
}) {
  const { paymentId } = await searchParams;

  return (
    <div className="container mx-auto flex min-h-[60vh] items-center px-4 py-12">
      <Card className="mx-auto w-full max-w-lg">
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <PaymentResult {...(paymentId !== undefined ? { paymentId } : {})} />
        </CardContent>
      </Card>
    </div>
  );
}
