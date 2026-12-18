"use client";
import { Button } from "@/ui/components/ui/button";
import { Input } from "@/ui/components/ui/input";
import { Field, FieldGroup, FieldLabel } from "@/ui/components/ui/field";
import { TextareaField } from "@/ui/components/molecules/TextareaField";

const InquiryForm = () => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert("문의 등록 기능은 준비 중입니다");
  };

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="inquiryTitle">제목</FieldLabel>
          <Input id="inquiryTitle" placeholder="문의 제목을 입력해주세요" />
        </Field>
        <TextareaField
          id="inquiryContent"
          name="inquiryContent"
          label="문의 내용"
          rows={4}
          placeholder="문의하실 내용을 자세히 적어주세요."
        />
        <Button type="submit" className="w-full">
          문의 등록하기
        </Button>
      </FieldGroup>
    </form>
  );
};

export { InquiryForm };
