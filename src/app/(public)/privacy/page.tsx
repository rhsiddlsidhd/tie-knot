import type { Metadata } from "next";
import { LEGAL_DOCUMENTS } from "@/domain/legal-document";
import { LegalDocument } from "@/ui/components/templates/LegalDocument";

const metadata: Metadata = { title: "개인정보 처리방침" };

// 법무 미검수 초안 — 서비스 오픈 전 검토 필요. 보호책임자 연락처는 TODO(legal).
export default function PrivacyPage() {
  return (
    <LegalDocument
      title={LEGAL_DOCUMENTS.privacy.title}
      effectiveDate={LEGAL_DOCUMENTS.privacy.effectiveDate}
      sections={LEGAL_DOCUMENTS.privacy.sections}
    />
  );
}

export { metadata };
