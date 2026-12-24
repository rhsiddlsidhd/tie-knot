import type { ReactNode } from "react";

import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

const AdminPageHeader = ({
  title,
  description,
  actions,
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
    {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
  </div>
);

export { AdminPageHeader };
export type { AdminPageHeaderProps };
