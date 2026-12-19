import type { Metadata } from "next";
import { Card, CardContent } from "@/ui/components/ui/card";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/ui/components/ui/accordion";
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
          <Accordion type="single" collapsible className="space-y-2">
            {MOCK_FAQS.map((faq) => (
              <AccordionItem key={faq.question} value={faq.question} asChild>
                <Card className="gap-0 px-4 py-0">
                  <AccordionTrigger>{faq.question}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground border-t pt-3 leading-relaxed">
                    {faq.answer}
                  </AccordionContent>
                </Card>
              </AccordionItem>
            ))}
          </Accordion>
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
