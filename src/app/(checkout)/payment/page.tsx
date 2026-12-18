export const dynamic = "force-dynamic";

import { CheckoutFormSection } from "./_components/CheckoutFormSection";
import { verifySession } from "@/server/data/auth";
import React from "react";

const page = async () => {
  await verifySession();

  return <CheckoutFormSection />;
};

export default page;
