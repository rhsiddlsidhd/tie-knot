"use client";

import { memo } from "react";
import type { ApiResponse } from "@/domain/error";
import { getFieldError } from "@/domain/error";
import { FieldError } from "@/ui/components/ui/field";
import { CloudinaryWidget } from "@/client/integrations/cloudinary/CloudinaryWidget";
import { ImageField } from "@/ui/components/molecules/ImageField";
import type { ImageItem } from "@/client/hooks/useImageList";
import { ProductFormSlideCard } from "./ProductFormSlideCard";

interface ThumbnailSlideProps {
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

const ThumbnailSlide = memo(
  ({
    state,
    items,
    stepError,
    isMobileInvitation,
    onAdd,
    onRemove,
    onPrevious,
    onNext,
  }: ThumbnailSlideProps) => {
    return (
      <ProductFormSlideCard
        step="thumbnail"
        title="썸네일 이미지"
        description="상품 목록에 표시될 대표 이미지입니다."
        required
        previousLabel="노출 설정"
        nextLabel={isMobileInvitation ? "미리보기 이미지" : "상세 이미지"}
        onPrevious={onPrevious}
        onNext={onNext}
      >
        <div className="space-y-2">
          <ImageField
            UploadWidget={CloudinaryWidget}
            id="thumbnail-input"
            folder="products/thumbnails"
            items={items}
            onAdd={onAdd}
            onRemove={onRemove}
            maxCount={1}
          />
          <input type="hidden" name="thumbnail" value={items[0]?.url ?? ""} />
          <FieldError>
            {getFieldError(state, "thumbnail") || stepError}
          </FieldError>
        </div>
      </ProductFormSlideCard>
    );
  },
);

ThumbnailSlide.displayName = "ThumbnailSlide";

export { ThumbnailSlide };
