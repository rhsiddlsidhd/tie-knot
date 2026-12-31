import { TypographyH2 } from "@/ui/components/atoms/TypographyH2";
import { TypographyP } from "@/ui/components/atoms/TypographyP";
import type { LegalDocumentSection } from "@/domain/legal-document";

interface LegalDocumentSectionsProps {
  sections: readonly LegalDocumentSection[];
}

const LegalDocumentSections = ({ sections }: LegalDocumentSectionsProps) => {
  return (
    <div className="space-y-8">
      {sections.map((section) => (
        <div key={section.heading} className="space-y-3">
          <TypographyH2 className="border-none text-xl font-bold">
            {section.heading}
          </TypographyH2>
          {section.paragraphs?.map((paragraph, index) => (
            <TypographyP
              key={index}
              className="text-muted-foreground text-sm leading-relaxed"
            >
              {paragraph}
            </TypographyP>
          ))}
          {section.items && (
            <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm leading-relaxed">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
};

export { LegalDocumentSections };
