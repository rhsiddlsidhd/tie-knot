import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";

import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";

interface AdminPageHeaderLink {
  label: string;
  href: string;
  icon?: LucideIcon;
  variant?: ComponentProps<typeof LinkButton>["variant"];
}

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  /** 관련 화면으로 가는 링크. 넘긴 순서대로 제목 오른쪽에 놓인다. */
  links?: readonly AdminPageHeaderLink[];
}

const AdminPageHeader = ({
  title,
  description,
  links = [],
}: AdminPageHeaderProps) => (
  <div
    data-slot="admin-page-header"
    className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
  >
    <div>
      <TypographyH1 className="mb-2 text-left text-3xl font-bold">
        {title}
      </TypographyH1>
      {description && <TypographyMuted>{description}</TypographyMuted>}
    </div>
    {links.length > 0 && (
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {links.map(({ label, href, icon: Icon, variant }) => (
          <LinkButton key={href} href={href} variant={variant}>
            {Icon && <Icon />}
            {label}
          </LinkButton>
        ))}
      </div>
    )}
  </div>
);

export { AdminPageHeader };
export type { AdminPageHeaderLink, AdminPageHeaderProps };
