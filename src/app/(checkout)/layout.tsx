import { Header } from "../_components/Header";
import { PageTitle } from "./_components/PageTitle";
import React from "react";

const CheckoutLayout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="bg-background flex min-h-screen w-full flex-col">
      <Header navigationType="MAIN" isLoginRequired />
      <main className="flex-1">
        <div className="container mx-auto px-4 pt-8 pb-20">
          <div className="mx-auto max-w-6xl">
            <PageTitle />

            {children}
          </div>
        </div>
      </main>
    </div>
  );
};

export default CheckoutLayout;
