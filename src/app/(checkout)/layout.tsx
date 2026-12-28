import { PageTitle } from "./_components/PageTitle";
import React from "react";

const CheckoutLayout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <main className="bg-background min-h-screen">
      <div className="container mx-auto px-4 pt-24 pb-20">
        <div className="mx-auto max-w-6xl">
          <PageTitle />

          {children}
        </div>
      </div>
    </main>
  );
};

export default CheckoutLayout;
