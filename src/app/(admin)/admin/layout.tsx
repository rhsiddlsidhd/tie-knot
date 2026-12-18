"use client";

import { useIsMobile } from "@/client/hooks/useIsMobile";
import { SidebarProvider } from "@/ui/components/ui/sidebar";
import { SidebarToggle } from "@/ui/components/organisms/SidebarToggle";
import type React from "react";
import { usePathname } from "next/navigation";
import { AdminModal } from "@/app/(admin)/admin/_components/AdminModal";
import { AppSidebar } from "@/ui/components/organisms/AppSidebar";
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isMobile = useIsMobile();

  return (
    <SidebarProvider isMobile={isMobile}>
      <div className="bg-background flex min-h-screen w-full min-w-0 pt-16">
        <AppSidebar navigationType="ADMIN" pathname={pathname} />
        <main className="min-w-0 flex-1">
          <div className="container mx-auto p-4">
            <SidebarToggle pathname={pathname} />
            <div className="pt-4">{children}</div>
          </div>
          <AdminModal />
        </main>
      </div>
    </SidebarProvider>
  );
}
