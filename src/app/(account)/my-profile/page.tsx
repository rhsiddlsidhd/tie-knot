export const dynamic = "force-dynamic";

import { ProfilePhotoButton } from "./_components/ProfilePhotoButton";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { BasicInfoForm } from "./_components/BasicInfoForm";
import { ChangePasswordForm } from "./_components/ChangePasswordForm";

import { verifySession, findUser } from "@/server/data/auth";
import { redirect } from "next/navigation";
import { ROUTES } from "@/domain/route";

const Page = async () => {
  const session = await verifySession();
  const user = await findUser({ id: session.userId });
  if (!user) return redirect(ROUTES.login);
  const { email, name, phone } = user;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <TypographyH1 className="mb-2 text-left text-3xl font-bold">
          프로필 관리
        </TypographyH1>
        <TypographyMuted>회원 정보를 수정하고 관리합니다.</TypographyMuted>
      </div>

      <ProfilePhotoButton />

      <BasicInfoForm email={email} name={name} phone={phone} />
      <ChangePasswordForm />
    </div>
  );
};

export default Page;
