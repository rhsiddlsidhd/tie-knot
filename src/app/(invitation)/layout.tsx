import { GuestbookModal } from "./_components/GuestbookModal";
import { GuestbookDemoProvider } from "@/client/context/guestbook-demo/GuestbookDemoProvider";
import React from "react";

const InvitationLayout = ({ children }: { children: React.ReactNode }) => {
  // theme, 공통 Style 정의

  return (
    <div className="min-h-screen bg-[var(--preview-background)]">
      <div className="bg-background border-muted-foreground-foreground mx-auto min-h-screen max-w-lg">
        <GuestbookDemoProvider>
          {children}
          <GuestbookModal />
        </GuestbookDemoProvider>
      </div>
    </div>
  );
};

export default InvitationLayout;
