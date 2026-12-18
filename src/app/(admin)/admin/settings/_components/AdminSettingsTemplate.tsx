"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/ui/components/ui/button";
import { Input } from "@/ui/components/ui/input";
import {
  Field,
  FieldContent,
  FieldLabel,
  FieldTitle,
  FieldDescription,
} from "@/ui/components/ui/field";
import { Switch } from "@/ui/components/ui/switch";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/ui/components/ui/tabs";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";

const notifyPreparing = () =>
  toast.message("설정 저장 기능은 준비 중입니다 — 실제로 저장되지 않습니다.");

const AdminSettingsTemplate = () => {
  const [allowSignup, setAllowSignup] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  return (
    <div className="space-y-6">
      <TypographyMuted>
        mock UI만 구현 — 실제 사이트 설정 저장 기능은 아직 없습니다.
      </TypographyMuted>

      <TypographyH1 className="text-left text-3xl font-bold">설정</TypographyH1>

      <Tabs defaultValue="general">
        <TabsList>
          <TabsTrigger value="general">일반</TabsTrigger>
          <TabsTrigger value="notifications">알림</TabsTrigger>
          <TabsTrigger value="payment">결제</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="max-w-md space-y-4 pt-2">
          <Field>
            <FieldLabel htmlFor="site-name">사이트명</FieldLabel>
            <Input id="site-name" defaultValue="tie-knot" />
          </Field>

          <Field>
            <FieldLabel htmlFor="support-email">고객센터 이메일</FieldLabel>
            <Input id="support-email" defaultValue="support@tie-knot.com" />
          </Field>

          <div className="border-border border-t pt-4" />

          <Field orientation="horizontal">
            <FieldContent>
              <FieldTitle>신규 가입 허용</FieldTitle>
              <FieldDescription>
                신규 사용자의 회원가입을 허용합니다
              </FieldDescription>
            </FieldContent>
            <Switch checked={allowSignup} onCheckedChange={setAllowSignup} />
          </Field>

          <Field orientation="horizontal">
            <FieldContent>
              <FieldTitle>유지보수 모드</FieldTitle>
              <FieldDescription>
                활성화 시 공개 화면 접속이 차단됩니다
              </FieldDescription>
            </FieldContent>
            <Switch
              checked={maintenanceMode}
              onCheckedChange={setMaintenanceMode}
            />
          </Field>

          <Button onClick={notifyPreparing}>저장하기</Button>
        </TabsContent>

        <TabsContent value="notifications" className="pt-2">
          <TypographyMuted>알림 설정은 준비 중입니다.</TypographyMuted>
        </TabsContent>

        <TabsContent value="payment" className="pt-2">
          <TypographyMuted>결제 설정은 준비 중입니다.</TypographyMuted>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export { AdminSettingsTemplate };
