import type { Metadata } from "next";
import { LEGAL_DOCUMENTS } from "@/domain/legal-document";
import { LegalDocument } from "@/ui/components/templates/LegalDocument";

const metadata: Metadata = { title: "이용약관" };

// 법무 미검수 초안 — 서비스 오픈 전 검토 필요.
export default function TermsPage() {
  return (
    <LegalDocument
      title={LEGAL_DOCUMENTS.terms.title}
      effectiveDate={LEGAL_DOCUMENTS.terms.effectiveDate}
      sections={LEGAL_DOCUMENTS.terms.sections}
    />
  );
}

export { metadata };
