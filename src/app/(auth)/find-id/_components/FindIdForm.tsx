import Link from "next/link";
import { Mail } from "lucide-react";

import { Card } from "@/ui/components/ui/card";
import { Button } from "@/ui/components/ui/button";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyLarge } from "@/ui/components/atoms/TypographyLarge";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";

import { InputField } from "@/ui/components/organisms/InputField";
import { LinkButton } from "@/ui/components/molecules/LinkButton";
import { getFieldError } from "@/core/utils/error";
import type { ApiResponse } from "@/core/domain/error";
import { ROUTES } from "@/core/domain/routes";

interface FindIdFormProps {
  action: (formData: FormData) => void;
  pending: boolean;
  state: ApiResponse<{ email: string }> | null;
}

const FindIdForm = ({ action, pending, state }: FindIdFormProps) => {
  const nameError = getFieldError(state, "name");
  const phoneError = getFieldError(state, "phone");

  if (state && state.success) {
    return (
      <div className="space-y-6">
        <div className="space-y-2 text-center">
          <TypographyH1 className="text-3xl font-[var(--font-NotoSerif)] font-bold">
            아이디 찾기 완료
          </TypographyH1>
          <TypographyMuted>
            입력하신 정보와 일치하는 아이디입니다
          </TypographyMuted>
        </div>

        <Card className="bg-muted/50 p-6">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 rounded-full p-3">
              <Mail className="text-primary h-6 w-6" />
            </div>
            <div>
              <TypographyMuted className="mb-1">
                회원님의 이메일
              </TypographyMuted>
              <TypographyLarge className="font-semibold">
                {state.data.email}
              </TypographyLarge>
            </div>
          </div>
        </Card>

        <div className="space-y-3">
          <LinkButton className="w-full" size="lg" href={ROUTES.login}>
            로그인하기
          </LinkButton>
          <LinkButton
            variant="outline"
            className="w-full bg-transparent"
            size="lg"
            href={ROUTES.findPw}
          >
            비밀번호 찾기
          </LinkButton>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center lg:text-left">
        <TypographyH1 className="text-left text-3xl font-[var(--font-NotoSerif)] font-bold">
          아이디 찾기
        </TypographyH1>
        <TypographyMuted>가입 시 등록한 정보를 입력해주세요</TypographyMuted>
      </div>

      <form action={action} className="space-y-4">
        <InputField
          id="name"
          name="name"
          label="이름"
          type="text"
          placeholder="홍길동"
          required
          error={nameError}
        />

        <InputField
          id="phone"
          name="phone"
          label="전화번호"
          type="tel"
          placeholder="010-1234-5678"
          required
          error={phoneError}
        />

        <Button type="submit" className="w-full" size="lg">
          아이디 찾기 {pending ? "중" : ""}
        </Button>
      </form>

      <div className="space-y-2 text-center">
        <TypographyMuted>
          비밀번호가 기억나지 않으신가요?
          <Link
            href={ROUTES.findPw}
            className="text-primary font-medium hover:underline"
          >
            비밀번호 찾기
          </Link>
        </TypographyMuted>
        <Link
          href={ROUTES.login}
          className="text-muted-foreground hover:text-foreground inline-block text-sm transition-colors"
        >
          로그인으로 돌아가기
        </Link>
      </div>
    </div>
  );
};

export { FindIdForm };
