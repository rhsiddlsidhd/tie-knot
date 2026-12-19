"use client";

import { createContext, useState, type ReactNode } from "react";
import { SidebarToggle } from "@/ui/components/organisms/SidebarToggle";

const BreadcrumbLabelContext = createContext<(label: string | null) => void>(
  () => {},
);

const AdminBreadcrumbProvider = ({
  pathname,
  children,
}: {
  pathname: string;
  children: ReactNode;
}) => {
  const [currentLabel, setCurrentLabel] = useState<string | null>(null);

  return (
    <BreadcrumbLabelContext.Provider value={setCurrentLabel}>
      <SidebarToggle pathname={pathname} currentLabel={currentLabel} />
      {children}
    </BreadcrumbLabelContext.Provider>
  );
};

export { AdminBreadcrumbProvider, BreadcrumbLabelContext };
