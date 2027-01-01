"use client";

import type { ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/ui/components/ui/dialog";
import { LegalDocumentSections } from "@/ui/components/molecules/LegalDocumentSections";
import { LEGAL_DOCUMENTS } from "@/domain/legal-document";
import type { LegalDocumentKind } from "@/domain/legal-document";

interface LegalDocumentDialogProps {
  kind: LegalDocumentKind;
  children: ReactNode;
  triggerClassName?: string;
}

const LegalDocumentDialog = ({
  kind,
  children,
  triggerClassName,
}: LegalDocumentDialogProps) => {
  const { title, effectiveDate, sections } = LEGAL_DOCUMENTS[kind];

  return (
    <Dialog>
      {/* asChild 금지: 서버 컴포넌트가 넘긴 버튼 요소는 lazy 참조로 도착할 수 있고 react-dialog가 쓰는 react-slot 1.2.3은 이를 그리지 못한다. */}
      <DialogTrigger className={triggerClassName}>{children}</DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>시행일: {effectiveDate}</DialogDescription>
        </DialogHeader>
        <div
          tabIndex={0}
          role="region"
          aria-label={title}
          className="focus-visible:ring-ring min-h-0 overflow-y-auto rounded-md p-2 text-left focus-visible:ring-2 focus-visible:outline-hidden focus-visible:ring-inset"
        >
          <LegalDocumentSections sections={sections} />
        </div>
      </DialogContent>
    </Dialog>
  );
};

export { LegalDocumentDialog };
