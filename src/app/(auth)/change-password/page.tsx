import { UpdatePasswordFormSection } from "./_components/UpdatePasswordFormSection";
import React, { Suspense } from "react";

const ResetPassword = () => {
  return (
    <Suspense>
      <UpdatePasswordFormSection />
    </Suspense>
  );
};

export default ResetPassword;
