import React from "react";
import { Logo } from "@/ui/components/atoms/Logo";
import { Card } from "@/ui/components/ui/card";

const AuthLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <main className="bg-background flex min-h-screen flex-col items-center justify-center gap-6 px-4 py-12">
      <Logo />
      <Card className="w-full max-w-md p-7 sm:p-8">{children}</Card>
    </main>
  );
};

export default AuthLayout;
