"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/ui/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/ui/components/ui/collapsible";
import { TypographyH3 } from "@/ui/components/atoms/TypographyH3";
import { TypographySmall } from "@/ui/components/atoms/TypographySmall";

import { BankField } from "@/ui/components/molecules/BankField";
import { InputField } from "@/ui/components/molecules/InputField";

import { ChevronDown } from "lucide-react";

import type { MobileInvitationContent } from "@/domain/mobile-invitation";
import { getBankOptions } from "@/domain/get-bank-options";
import type { BanksResponse } from "@/domain/schemas/bank";

import { useState } from "react";

type ParentRole = "father" | "mother";

const PARENTS: { id: ParentRole; title: string }[] = [
  { id: "father", title: "아버님" },
  { id: "mother", title: "어머님" },
];

interface ParentsInfoSectionProps {
  data?: Pick<MobileInvitationContent, "groom" | "bride"> | null;
  banks?: BanksResponse;
}

const ParentsInfoSection = ({ data, banks }: ParentsInfoSectionProps) => {
  const bankOptions = getBankOptions(banks);
  const [groomParentsOpen, setGroomParentsOpen] = useState(false);
  const [brideParentsOpen, setBrideParentsOpen] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle>혼주 정보</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Groom Parents */}
        <Collapsible open={groomParentsOpen} onOpenChange={setGroomParentsOpen}>
          <CollapsibleTrigger className="bg-muted/50 hover:bg-muted flex w-full items-center justify-between rounded-lg p-4 transition-colors">
            <TypographyH3 className="text-foreground font-semibold">
              신랑측 혼주 정보
            </TypographyH3>
            <ChevronDown
              className={`text-muted-foreground h-5 w-5 transition-transform ${
                groomParentsOpen ? "rotate-180" : ""
              }`}
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4">
            <div className="space-y-6 px-4">
              {PARENTS.map((parent) => (
                <div className="space-y-4" key={parent.id}>
                  <TypographySmall className="text-muted-foreground font-medium">
                    {parent.title}
                  </TypographySmall>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <InputField
                      placeholder="이름"
                      id={`groomParents.${parent.id}.name`}
                      name={`groom_parents_${parent.id}_name`}
                      label="이름"
                      type="text"
                      defaultValue={data?.groom?.[parent.id]?.name}
                    />
                    <InputField
                      id={`groomParents.${parent.id}.phone`}
                      name={`groom_parents_${parent.id}_phone`}
                      label="연락처"
                      type="tel"
                      placeholder="010-1234-5678"
                      defaultValue={data?.groom?.[parent.id]?.phone}
                    />
                    <div className="col-span-2">
                      <BankField
                        id={`groom_parents_${parent.id}`}
                        defaultBankName={data?.groom?.[parent.id]?.bankName}
                        defaultAccountNumber={
                          data?.groom?.[parent.id]?.accountNumber
                        }
                        options={bankOptions}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Bride Parents */}
        <Collapsible open={brideParentsOpen} onOpenChange={setBrideParentsOpen}>
          <CollapsibleTrigger className="bg-muted/50 hover:bg-muted flex w-full items-center justify-between rounded-lg p-4 transition-colors">
            <TypographyH3 className="text-foreground font-semibold">
              신부측 혼주 정보
            </TypographyH3>
            <ChevronDown
              className={`text-muted-foreground h-5 w-5 transition-transform ${
                brideParentsOpen ? "rotate-180" : ""
              }`}
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4">
            <div className="space-y-6 px-4">
              {PARENTS.map((parent) => (
                <div className="space-y-4" key={parent.id}>
                  <TypographySmall className="text-muted-foreground font-medium">
                    {parent.title}
                  </TypographySmall>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <InputField
                      placeholder="이름"
                      id={`brideParents.${parent.id}.name`}
                      name={`bride_parents_${parent.id}_name`}
                      label="이름"
                      type="text"
                      defaultValue={data?.bride?.[parent.id]?.name}
                    />
                    <InputField
                      id={`brideParents.${parent.id}.phone`}
                      name={`bride_parents_${parent.id}_phone`}
                      label="연락처"
                      type="tel"
                      placeholder="010-1234-5678"
                      defaultValue={data?.bride?.[parent.id]?.phone}
                    />
                    <div className="col-span-2">
                      <BankField
                        id={`bride_parents_${parent.id}`}
                        defaultBankName={data?.bride?.[parent.id]?.bankName}
                        defaultAccountNumber={
                          data?.bride?.[parent.id]?.accountNumber
                        }
                        options={bankOptions}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
};

export { ParentsInfoSection };
