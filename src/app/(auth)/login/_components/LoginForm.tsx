import Link from "next/link";
import { Globe } from "lucide-react";

import { Button } from "@/ui/components/ui/button";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { Checkbox } from "@/ui/components/ui/checkbox";
import { Field, FieldLabel } from "@/ui/components/ui/field";

import { InputField } from "@/ui/components/molecules/InputField";
import { ROUTES } from "@/domain/route";
interface LoginFormProps {
  action: (formData: FormData) => void;
  pending: boolean;
  // getFieldError는 필드 오류가 없을 때 undefined를 반환한다.
  emailError?: string | undefined;
  passwordError?: string | undefined;
}

const LoginForm = ({
  action,
  pending,
  emailError,
  passwordError,
}: LoginFormProps) => {
  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center lg:text-left">
        <TypographyH1 className="text-left text-3xl font-[var(--font-NotoSerif)] font-bold">
          로그인
        </TypographyH1>
        <TypographyMuted className="text-sm">
          계정에 로그인하여 청첩장을 만들어보세요
        </TypographyMuted>
      </div>

      <form action={action} className="space-y-4">
        <InputField
          id="email"
          name="email"
          label="이메일"
          type="email"
          placeholder="your@email.com"
          required
          error={emailError}
        />

        <InputField
          id="password"
          name="password"
          label="비밀번호"
          type="password"
          placeholder="••••••••"
          required
          error={passwordError}
        />

        <Field orientation="horizontal" className="gap-2">
          <Checkbox id="remember" name="remember" />
          <FieldLabel
            htmlFor="remember"
            className="cursor-pointer text-sm font-normal"
          >
            로그인 상태 유지
          </FieldLabel>
        </Field>

        <Button type="submit" className="w-full" size="lg" disabled={pending}>
          {pending ? "로그인 중..." : "로그인"}
        </Button>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="border-border w-full border-t" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="bg-background text-muted-foreground px-4">또는</span>
        </div>
      </div>

      {/* OAuth 미구현 — 연동 전까지 비활성 안내만 */}
      <Button
        type="button"
        variant="outline"
        className="w-full bg-transparent"
        size="lg"
        disabled
      >
        <Globe className="mr-2 h-5 w-5" />
        Google로 계속하기 (준비 중)
      </Button>
      <TypographyMuted className="text-center text-xs">
        소셜 계정 연동은 준비 중입니다. 이메일 계정을 이용해 주세요.
      </TypographyMuted>

      <div className="space-y-2 text-center">
        <TypographyMuted>
          아직 계정이 없으신가요?{" "}
          <Link
            href={ROUTES.signup}
            className="text-primary font-medium hover:underline"
          >
            회원가입
          </Link>
        </TypographyMuted>
        <div className="flex items-center justify-center gap-2 text-sm">
          <Link
            href={ROUTES.findId}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            아이디 찾기
          </Link>
          <span className="text-muted-foreground">·</span>
          <Link
            href={ROUTES.findPw}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            비밀번호 찾기
          </Link>
        </div>
      </div>
    </div>
  );
};

export { LoginForm };
