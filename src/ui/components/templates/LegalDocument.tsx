import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { LegalDocumentSections } from "@/ui/components/molecules/LegalDocumentSections";
import type { LegalDocumentSection } from "@/domain/legal-document";

interface LegalDocumentProps {
  title: string;
  effectiveDate: string;
  sections: readonly LegalDocumentSection[];
}

const LegalDocument = ({
  title,
  effectiveDate,
  sections,
}: LegalDocumentProps) => {
  return (
    <div className="max-w-2xl space-y-10">
      <div className="space-y-2">
        <TypographyH1 className="text-left text-3xl font-bold">
          {title}
        </TypographyH1>
        <TypographyMuted>시행일: {effectiveDate}</TypographyMuted>
      </div>

      <LegalDocumentSections sections={sections} />
    </div>
  );
};

export { LegalDocument };
