"use client";

import { useIsMobile } from "@/client/hooks/useIsMobile";
import { SidebarProvider } from "@/ui/components/ui/sidebar";
import { SidebarToggle } from "@/ui/components/organisms/SidebarToggle";
import { AppSidebar } from "@/ui/components/organisms/AppSidebar";
import { usePathname } from "next/navigation";

const Layout = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const isMobile = useIsMobile();
  const navigationType = pathname.startsWith("/my-profile")
    ? "MY_PROFILE"
    : "MY_ORDER";

  return (
    <SidebarProvider isMobile={isMobile}>
      <div className="bg-background flex min-h-screen w-full min-w-0 pt-16">
        <AppSidebar navigationType={navigationType} pathname={pathname} />
        <main className="min-w-0 flex-1">
          <div className="container mx-auto px-4 pt-4 pb-20">
            <SidebarToggle pathname={pathname} />
            <div className="pt-4">{children}</div>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default Layout;
