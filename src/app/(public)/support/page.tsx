import type { Metadata } from "next";
import { ChevronDownIcon } from "lucide-react";
import { Card, CardContent } from "@/ui/components/ui/card";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyH2 } from "@/ui/components/atoms/TypographyH2";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { MOCK_FAQS } from "./_constants/faqs";
import { InquiryForm } from "./_components/InquiryForm";

const metadata: Metadata = { title: "고객센터" };

// 정적 셸 — mock 데이터로 화면만 구현, 실제 FAQ/문의 폼(API 연동)은 별도 작업.
export default function SupportPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-10">
        <div>
          <TypographyH1 className="mb-2 text-left text-3xl font-bold">
            고객센터
          </TypographyH1>
          <TypographyMuted>
            자주 묻는 질문을 확인하거나 1:1 문의를 남겨주세요.
          </TypographyMuted>
        </div>

        <div className="space-y-4">
          <TypographyH2 className="border-none text-xl font-bold">
            자주 묻는 질문
          </TypographyH2>
          <div className="space-y-2">
            {MOCK_FAQS.map((faq) => (
              <Card
                key={faq.question}
                className="gap-0 px-4 py-0 last:border-b-0"
              >
                <details name="faq" className="group">
                  <summary className="focus-visible:ring-ring/50 flex cursor-default list-none items-start justify-between gap-4 rounded-md py-4 text-sm font-medium transition-shadow outline-none hover:underline focus-visible:ring-[3px] [&::-webkit-details-marker]:hidden">
                    <h3>{faq.question}</h3>
                    <ChevronDownIcon className="text-muted-foreground pointer-events-none size-4 shrink-0 translate-y-0.5 group-open:rotate-180 motion-safe:transition-transform motion-safe:duration-200" />
                  </summary>
                  <p className="text-muted-foreground border-t pt-3 pb-4 text-sm leading-relaxed">
                    {faq.answer}
                  </p>
                </details>
              </Card>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <TypographyH2 className="border-none text-xl font-bold">
            1:1 문의하기
          </TypographyH2>
          <Card>
            <CardContent>
              <InquiryForm />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export { metadata };
