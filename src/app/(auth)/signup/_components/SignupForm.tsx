"use client";

import { useState } from "react";

import Link from "next/link";
import { Globe } from "lucide-react";

import { Checkbox } from "@/ui/components/ui/checkbox";
import { Button } from "@/ui/components/ui/button";
import { Field, FieldLabel } from "@/ui/components/ui/field";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";

import { InputField } from "@/ui/components/molecules/InputField";
import { LegalDocumentDialog } from "@/ui/components/organisms/LegalDocumentDialog";
import { getFieldError } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";
import { ROUTES } from "@/domain/route";

interface SignupFormProps {
  action: (formData: FormData) => void;
  pending: boolean;
  state: ApiResponse<{ message: string }> | null;
}

const SignupForm = ({ action, pending, state }: SignupFormProps) => {
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [agreedToPrivacy, setAgreedToPrivacy] = useState(false);

  const nameError = getFieldError(state, "name");
  const emailError = getFieldError(state, "email");
  const phoneError = getFieldError(state, "phone");
  const passwordError = getFieldError(state, "password");
  const confirmPasswordError = getFieldError(state, "confirmPassword");

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center lg:text-left">
        <TypographyH1 className="text-left text-3xl font-bold">
          회원가입
        </TypographyH1>
        <TypographyMuted>새 계정을 만들어 시작하세요</TypographyMuted>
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
          id="email"
          name="email"
          label="이메일"
          type="email"
          placeholder="your@email.com"
          required
          error={emailError}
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

        <InputField
          id="password"
          name="password"
          label="비밀번호"
          type="password"
          placeholder="••••••••"
          required
          error={passwordError}
        />

        <InputField
          id="confirmPassword"
          name="confirmPassword"
          label="비밀번호 확인"
          type="password"
          placeholder="••••••••"
          required
          error={confirmPasswordError}
        />

        <div className="space-y-3 pt-2">
          <Field
            orientation="horizontal"
            className="flex-wrap gap-2 [&>[data-slot=field-label]]:basis-36"
          >
            <Checkbox
              id="terms"
              checked={agreedToTerms}
              onCheckedChange={(checked) =>
                setAgreedToTerms(checked as boolean)
              }
            />
            <FieldLabel
              htmlFor="terms"
              className="cursor-pointer text-sm font-normal break-keep"
            >
              이용약관에 동의합니다 (필수)
            </FieldLabel>
            <LegalDocumentDialog
              kind="terms"
              triggerClassName="text-primary ml-auto cursor-pointer text-xs hover:underline"
            >
              이용약관 보기
            </LegalDocumentDialog>
          </Field>

          <Field
            orientation="horizontal"
            className="flex-wrap gap-2 [&>[data-slot=field-label]]:basis-36"
          >
            <Checkbox
              id="privacy"
              checked={agreedToPrivacy}
              onCheckedChange={(checked) =>
                setAgreedToPrivacy(checked as boolean)
              }
            />
            <FieldLabel
              htmlFor="privacy"
              className="cursor-pointer text-sm font-normal break-keep"
            >
              개인정보 처리방침에 동의합니다 (필수)
            </FieldLabel>
            <LegalDocumentDialog
              kind="privacy"
              triggerClassName="text-primary ml-auto cursor-pointer text-xs hover:underline"
            >
              개인정보 처리방침 보기
            </LegalDocumentDialog>
          </Field>
        </div>

        <Button
          type="submit"
          className="w-full"
          size="lg"
          disabled={!agreedToPrivacy || !agreedToTerms || pending}
        >
          회원가입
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
        <Globe className="aspect-square w-4" />
        Google로 가입하기 (준비 중)
      </Button>
      <TypographyMuted className="text-center text-xs">
        소셜 계정 연동은 준비 중입니다. 이메일 계정을 이용해 주세요.
      </TypographyMuted>

      <div className="text-center">
        <TypographyMuted>
          이미 계정이 있으신가요?{" "}
          <Link
            href={ROUTES.login}
            className="text-primary font-medium hover:underline"
          >
            로그인
          </Link>
        </TypographyMuted>
      </div>
    </div>
  );
};

export { SignupForm };
