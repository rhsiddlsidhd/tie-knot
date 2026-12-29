"use client";

import type React from "react";
import { useActionState, useEffect, useReducer } from "react";
import { updateProductAction } from "@/server/actions/update-product-action";
import type { Product } from "@/domain/product";
import { EDITABLE_PRODUCT_STATUS_OPTIONS } from "@/domain/product";
import { Spinner } from "@/ui/components/ui/spinner";
import { DiscountField } from "@/ui/components/molecules/DiscountField";
import { CloudinaryWidget } from "@/client/integrations/cloudinary/CloudinaryWidget";
import { ImageField } from "@/ui/components/molecules/ImageField";
import { InputField } from "@/ui/components/molecules/InputField";
import { SelectField } from "@/ui/components/molecules/SelectField";
import { SwitchField } from "@/ui/components/molecules/SwitchField";
import { TextareaField } from "@/ui/components/molecules/TextareaField";
import { FieldFrame } from "@/ui/components/molecules/FieldFrame";
import { FormSectionCard } from "../../../../_components/FormSectionCard";
import { Input } from "@/ui/components/ui/input";
import { Button } from "@/ui/components/ui/button";
import { Checkbox } from "@/ui/components/ui/checkbox";
import { Field, FieldLabel, FieldError } from "@/ui/components/ui/field";
import { TypographyH4 } from "@/ui/components/atoms/TypographyH4";

import { usePremiumFeature } from "@/client/hooks/usePremiumFeature";
import { useImageList } from "@/client/hooks/useImageList";

import {
  getCategoryOptions,
  getSubCategoryOptions,
  MOBILE_WEDDING_INVITATION_SUB_CATEGORY,
} from "@/domain/product-category";
import { getFieldError, hasFieldErrors } from "@/domain/error";
import type { ProductCategory } from "@/domain/product-category";
import {
  isProductTypeAllowed,
  PRODUCT_TYPE_LABELS,
} from "@/domain/product-type";
import { getMobileInvitationThemeOptions } from "@/domain/theme";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/domain/route";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { clearListCache } from "../../../../_utils/clear-list-cache";
import { ADMIN_PRODUCTS_ENDPOINT } from "../../../_constants/admin-products-endpoint";
import {
  createProductEditFormState,
  productEditFormReducer,
} from "../_utils/product-edit-form-reducer";

interface ProductEditFormProps {
  product: Product;
}

const ProductEditForm = ({ product }: ProductEditFormProps) => {
  const [state, action, pending] = useActionState(
    updateProductAction.bind(null, product.id),
    null,
  );
  const router = useRouter();
  const { premiumFeatures, loading } = usePremiumFeature();
  const [form, dispatch] = useReducer(
    productEditFormReducer,
    product,
    createProductEditFormState,
  );
  const thumbnail = useImageList([product.thumbnail]);
  const images = useImageList(product.images);

  const handleMinQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    dispatch({
      type: "CHANGE_MIN_QUANTITY",
      payload: raw === "" ? NaN : Number(raw),
    });
  };

  const thumbnailError = getFieldError(state, "thumbnail");
  const titleError = getFieldError(state, "title");
  const descriptionError = getFieldError(state, "description");
  const imagesError = getFieldError(state, "images");
  const minQuantityError = getFieldError(state, "minQuantity");
  const maxQuantityError = getFieldError(state, "maxQuantity");
  const isMobileInvitation =
    form.subCategory === MOBILE_WEDDING_INVITATION_SUB_CATEGORY;

  useEffect(() => {
    if (!state) return;
    if (state.success) {
      toast.message(state.data.message);
      clearListCache(ADMIN_PRODUCTS_ENDPOINT);
      router.push(ROUTES.admin.products.root);
    } else if (!hasFieldErrors(state.error)) {
      toast.error(state.error.message);
    }
  }, [state, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner />
      </div>
    );
  }

  return (
    <form action={action} className="space-y-6">
      {form.featureIds.map((featureId) => (
        <input
          key={featureId}
          type="hidden"
          name="featureIds"
          value={featureId}
        />
      ))}

      <FormSectionCard title="썸네일 이미지" required>
        <ImageField
          UploadWidget={CloudinaryWidget}
          id="edit-thumbnail-input"
          folder="products/thumbnails"
          items={thumbnail.items}
          onAdd={(urls) => {
            thumbnail.items.forEach((item) => thumbnail.remove(item.id));
            thumbnail.add(urls);
          }}
          onRemove={thumbnail.remove}
          maxCount={1}
          sizes="490px"
        />
        <input
          type="hidden"
          name="thumbnail"
          value={thumbnail.getUrls()[0] ?? ""}
        />
        <FieldError className="mt-2">{thumbnailError}</FieldError>
      </FormSectionCard>

      <FormSectionCard title="기본 정보" contentClassName="space-y-6" required>
        <InputField
          id="edit-title"
          name="title"
          label="상품명"
          defaultValue={product.title}
          placeholder="예: 엘레강트 로즈 청첩장"
          required
          error={titleError}
        />

        <TextareaField
          id="edit-description"
          name="description"
          label="상품 설명"
          defaultValue={product.description}
          placeholder="상품에 대한 자세한 설명을 입력하세요."
          rows={3}
          required
          error={descriptionError}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField
            id="edit-category"
            name="category"
            defaultValue={form.category}
            onValueChange={(value) =>
              dispatch({
                type: "CHANGE_CATEGORY",
                payload: value as ProductCategory,
              })
            }
            placeholder="카테고리를 선택하세요"
            data={getCategoryOptions().filter(
              ({ value }) =>
                value !== "all" &&
                getSubCategoryOptions(value).some((option) =>
                  isProductTypeAllowed(option.value, product.productType),
                ),
            )}
            error={getFieldError(state, "category")}
            required
          >
            카테고리(대분류)
          </SelectField>

          <SelectField
            id="edit-subCategory"
            name="subCategory"
            defaultValue={form.subCategory}
            onValueChange={(value) =>
              dispatch({ type: "CHANGE_SUB_CATEGORY", payload: value })
            }
            placeholder="서브 카테고리를 선택하세요"
            data={getSubCategoryOptions(form.category).filter(({ value }) =>
              isProductTypeAllowed(value, product.productType),
            )}
            error={getFieldError(state, "subCategory")}
            required
          >
            서브 카테고리
          </SelectField>

          <FieldFrame id="edit-productType" label="상품 종류">
            <Input
              id="edit-productType"
              value={PRODUCT_TYPE_LABELS[product.productType]}
              readOnly
            />
          </FieldFrame>

          {isMobileInvitation && (
            <SelectField
              id="edit-theme"
              name="theme"
              defaultValue={form.theme}
              onValueChange={(value) =>
                dispatch({ type: "CHANGE_THEME", payload: value })
              }
              placeholder="테마를 선택하세요"
              data={getMobileInvitationThemeOptions()}
            >
              테마
            </SelectField>
          )}
        </div>

        <div className="space-y-2">
          <SelectField
            id="edit-status"
            name="status"
            defaultValue={form.status}
            onValueChange={(value) => {
              const statusOption = EDITABLE_PRODUCT_STATUS_OPTIONS.find(
                (option) => option.value === value,
              );
              if (!statusOption) return;

              dispatch({
                type: "CHANGE_STATUS",
                payload: statusOption.value,
              });
            }}
            placeholder="판매 상태를 선택하세요"
            data={[...EDITABLE_PRODUCT_STATUS_OPTIONS]}
            required
          >
            판매 상태
          </SelectField>
        </div>
      </FormSectionCard>

      <FormSectionCard title="가격 정보" contentClassName="space-y-6" required>
        <div className="flex flex-col gap-6">
          <InputField
            id="edit-price"
            name="price"
            label="기본 가격"
            type="number"
            defaultValue={product.price}
            placeholder="0"
            min={0}
            step={1}
            suffix="원"
            required
            error={getFieldError(state, "price")}
          />

          <DiscountField
            idPrefix="edit-product-discount"
            defaultType={product.discount.discountType}
            defaultValue={product.discount.value}
            error={getFieldError(state, "discount")}
          />
        </div>

        <input
          type="hidden"
          name="isPremium"
          value={form.isPremium ? "true" : "false"}
        />
        <SwitchField
          id="edit-isPremium"
          label="프리미엄 상품"
          description="추가 유료 옵션을 제공하는 상품입니다."
          checked={form.isPremium}
          onCheckedChange={(checked) =>
            dispatch({ type: "TOGGLE_PREMIUM", payload: checked })
          }
        />

        {form.isPremium && (
          <div className="space-y-4 rounded-lg border border-dashed p-4">
            <TypographyH4 className="font-medium">
              프리미엄 기능 선택
            </TypographyH4>
            <div className="grid grid-cols-2 gap-3">
              {premiumFeatures.map((feature) => (
                <Field
                  key={feature.code}
                  orientation="horizontal"
                  className="gap-2"
                >
                  <Checkbox
                    id={`edit-feature-${feature.code}`}
                    checked={form.featureIds.includes(feature.id)}
                    onCheckedChange={(checked) =>
                      dispatch({
                        type: "TOGGLE_PREMIUM_FEATURE",
                        payload: { id: feature.id, checked: !!checked },
                      })
                    }
                  />
                  <FieldLabel
                    htmlFor={`edit-feature-${feature.code}`}
                    className="cursor-pointer text-sm leading-none font-medium"
                  >
                    {feature.label}
                  </FieldLabel>
                </Field>
              ))}
            </div>
          </div>
        )}
      </FormSectionCard>

      <FormSectionCard title="노출 설정" contentClassName="space-y-6">
        <input
          type="hidden"
          name="isFeatured"
          value={form.isFeature ? "true" : "false"}
        />
        <SwitchField
          id="edit-feature"
          label="추천 상품"
          description="상품 목록에서 먼저 보이고 추천 배지가 붙습니다."
          checked={form.isFeature}
          onCheckedChange={(checked) =>
            dispatch({ type: "TOGGLE_FEATURED", payload: checked })
          }
        />

        <InputField
          id="edit-priority"
          name="priority"
          label="추천 우선순위"
          type="number"
          defaultValue={product.priority}
          placeholder="0"
          min={0}
          max={100}
          step={1}
          error={getFieldError(state, "priority")}
        />
      </FormSectionCard>

      <FormSectionCard title="상세 이미지" required={!isMobileInvitation}>
        <ImageField
          UploadWidget={CloudinaryWidget}
          id="edit-images-upload"
          folder="products/images"
          items={images.items}
          onAdd={images.add}
          onRemove={images.remove}
        />
        {images.items.map((item) => (
          <input key={item.id} type="hidden" name="images" value={item.url} />
        ))}
        <FieldError className="mt-2">{imagesError}</FieldError>
      </FormSectionCard>

      <FormSectionCard title="구매 수량" required>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            id="edit-minQuantity"
            name="minQuantity"
            label="최소 구매 수량"
            type="number"
            min={1}
            step={1}
            required
            value={Number.isNaN(form.minQuantity) ? "" : form.minQuantity}
            onChange={handleMinQuantityChange}
            error={minQuantityError}
          />

          <div className="space-y-2">
            {form.isUnlimitedMax ? (
              <FieldFrame id="edit-maxQuantity-display" label="최대 구매 수량">
                <Input
                  id="edit-maxQuantity-display"
                  type="number"
                  disabled
                  placeholder="무제한"
                />
                <input type="hidden" name="maxQuantity" value="0" />
              </FieldFrame>
            ) : (
              <InputField
                id="edit-maxQuantity"
                name="maxQuantity"
                label="최대 구매 수량"
                type="number"
                min={1}
                step={1}
                required
                defaultValue={form.maxQuantityDefault}
              />
            )}
            <Field orientation="horizontal" className="gap-2 pt-1">
              <Checkbox
                id="edit-isUnlimitedMax"
                checked={form.isUnlimitedMax}
                onCheckedChange={(checked) =>
                  dispatch({
                    type: "TOGGLE_UNLIMITED_MAX",
                    payload: !!checked,
                  })
                }
              />
              <FieldLabel
                htmlFor="edit-isUnlimitedMax"
                className="cursor-pointer text-sm font-normal"
              >
                무제한
              </FieldLabel>
            </Field>
            <FieldError className="mt-2">{maxQuantityError}</FieldError>
          </div>
        </div>
      </FormSectionCard>

      <div className="flex justify-end gap-4">
        <LinkButton variant="outline" href={ROUTES.admin.products.root}>
          취소
        </LinkButton>
        <Button type="submit" className="min-w-30" disabled={pending}>
          {pending ? "수정 중..." : "상품 수정"}
        </Button>
      </div>
    </form>
  );
};

export { ProductEditForm };
