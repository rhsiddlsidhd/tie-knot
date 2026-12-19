"use client";

import { memo } from "react";
import type { ApiResponse } from "@/domain/error";
import { getFieldError } from "@/domain/error";
import { FieldError } from "@/ui/components/ui/field";
import { CloudinaryWidget } from "@/client/integrations/cloudinary/CloudinaryWidget";
import { ImageField } from "@/ui/components/molecules/ImageField";
import type { ImageItem } from "@/client/hooks/useImageList";
import { ProductFormSlideCard } from "./ProductFormSlideCard";

interface DetailImagesSlideProps {
  state: ApiResponse<{ message: string }> | null;
  items: ImageItem[];
  // 폼에서 현재 단계의 오류가 없으면 undefined를 전달한다.
  stepError?: string | undefined;
  isMobileInvitation: boolean;
  onAdd: (urls: string[]) => void;
  onRemove: (id: string) => void;
  onPrevious: () => void;
  onNext: () => void;
}

const DetailImagesSlide = memo(
  ({
    state,
    items,
    stepError,
    isMobileInvitation,
    onAdd,
    onRemove,
    onPrevious,
    onNext,
  }: DetailImagesSlideProps) => {
    return (
      <ProductFormSlideCard
        step="images"
        title="상세 이미지"
        description={
          isMobileInvitation
            ? "선택사항입니다. 등록하지 않아도 됩니다."
            : "상품 상세 페이지에 표시될 이미지를 최소 1장 등록해주세요."
        }
        required={!isMobileInvitation}
        previousLabel={isMobileInvitation ? "미리보기 이미지" : "썸네일 이미지"}
        nextLabel="구매 수량"
        onPrevious={onPrevious}
        onNext={onNext}
      >
        <ImageField
          UploadWidget={CloudinaryWidget}
          id="images-upload"
          folder="products/images"
          items={items}
          onAdd={onAdd}
          onRemove={onRemove}
        />
        {items.map((item) => (
          <input key={item.id} type="hidden" name="images" value={item.url} />
        ))}
        <FieldError className="mt-2">
          {getFieldError(state, "images") || stepError}
        </FieldError>
      </ProductFormSlideCard>
    );
  },
);

DetailImagesSlide.displayName = "DetailImagesSlide";

export { DetailImagesSlide };
