import "server-only";
import type { Model } from "mongoose";
import mongoose, { model, Schema } from "mongoose";
import type { ProductCategory, SubCategory } from "@/domain/product-category";
import { PRODUCT_TYPES, type ProductType } from "@/domain/product-type";
import type { MobileInvitationTheme } from "@/domain/theme";
import type { Discount, ProductStatus } from "@/domain/product";
import {
  DISCOUNT_TYPE,
  DISCOUNT_TYPES,
  PRODUCT_STATUSES,
} from "@/domain/product";
import {
  SUB_CATEGORY_MAP,
  PRODUCT_CATEGORIES,
} from "@/domain/product-category";
import { MOBILE_INVITATION_THEMES } from "@/domain/theme";

type Status = ProductStatus;

const discountSchema = new Schema(
  {
    discountType: {
      type: String,
      enum: DISCOUNT_TYPES,
      default: DISCOUNT_TYPE.RATE,
    },
    value: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator(
          this: Partial<Discount> | mongoose.Query<unknown, ProductDocument>,
          value: number,
        ) {
          // 부분 갱신에서는 변경값이나 필터로 정액 할인임이 확인될 때만 1 초과를 허용한다.
          const discountType =
            this instanceof mongoose.Query
              ? (this.get("discount.discountType") ??
                this.getFilter()["discount.discountType"])
              : this.discountType;
          return discountType === DISCOUNT_TYPE.AMOUNT || value <= 1;
        },
        message: "할인율은 100% 이하여야 합니다.",
      },
    },
  },
  { _id: false },
);

interface ProductDb {
  authorId: string;
  title: string;
  description: string;
  thumbnail: string;
  price: number;
  productType: ProductType;
  category: ProductCategory;
  subCategory: SubCategory;
  isPremium: boolean;
  featureIds?: mongoose.Types.ObjectId[];
  isFeatured: boolean;
  priority: number;
  likes: mongoose.Types.ObjectId[];
  likesCount: number;
  views: number;
  salesCount: number;
  discount: Discount;
  status: Status;
  // 스키마가 default: null이라 모든 문서에 항상 존재한다 — optional이 아니라 nullable.
  deletedAt: Date | null;
  images: string[];
  minQuantity: number;
  maxQuantity: number;
  // Review 컬렉션 aggregate 결과 캐시 — 리뷰 write마다 server/data/review.ts가 재계산해 갱신한다.
  ratingAverage: number;
  ratingCount: number;
}

interface ProductDocument extends ProductDb {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// digital 상품(모바일 초대장) 전용 필드 — mongoose discriminator로 base(ProductDocument)에 병합된다.
interface MobileInvitationProductDocument extends ProductDocument {
  previewUrl?: string;
  theme?: MobileInvitationTheme;
}

const productDocumentSchema = new Schema<ProductDocument>(
  {
    authorId: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    thumbnail: { type: String, required: true },
    price: { type: Number, required: true },
    // 배송과 구매 후 정보 입력을 정하는 값이라 등록한 뒤에는 바꾸지 않는다.
    productType: {
      type: String,
      enum: PRODUCT_TYPES,
      required: true,
      immutable: true,
    },
    category: {
      type: String,
      enum: PRODUCT_CATEGORIES,
      required: true,
    },
    subCategory: {
      type: String,
      required: true,
      validate: {
        validator: async function (
          this:
            | mongoose.Document<unknown, unknown, ProductDocument>
            | mongoose.Query<unknown, ProductDocument>,
          value: string,
        ) {
          let category = this.get("category") as ProductCategory | undefined;
          if (!category && "getQuery" in this) {
            const existing = await (
              this.model as mongoose.Model<ProductDocument>
            )
              .findOne(this.getQuery())
              .select("category")
              .lean();
            // 대상 문서가 아예 없으면 subCategory 유효성을 판단할 근거가 없다 —
            // false로 떨어뜨려 ValidationError(INTERNAL)를 내면 findOneAndUpdate가
            // 원래 냈어야 할 "매치 없음"(→ NOT_FOUND) 결과를 가로채게 된다. 검증을
            // 건너뛰어 update 자체가 매치 없이 끝나도록 위임한다.
            if (!existing) return true;
            category = existing.category;
          }
          // 카테고리가 5종으로 늘면서 SUB_CATEGORY_MAP 인덱싱 결과가 카테고리별로 다른
          // 리터럴 배열 타입의 union이 된다 — 명시적으로 readonly string[]로 넓혀야
          // .includes()가 "not assignable to parameter of type 'never'"로 막히지 않는다.
          const allowed: readonly string[] | undefined =
            SUB_CATEGORY_MAP[category as ProductCategory];
          return allowed?.includes(value) ?? false;
        },
        message: (props: { value: string }) =>
          `'${props.value}'는 해당 카테고리에서 허용되지 않는 subCategory입니다.`,
      },
    },
    isFeatured: { type: Boolean, default: false },
    priority: { type: Number, default: 0 },
    likes: {
      type: [{ type: Schema.Types.ObjectId, ref: "User" }],
      default: [],
    },
    likesCount: { type: Number, default: 0, min: 0 },
    views: { type: Number, default: 0 },
    salesCount: { type: Number, default: 0 },
    discount: {
      type: discountSchema,
      default: () => ({ discountType: DISCOUNT_TYPE.RATE, value: 0 }),
    },
    isPremium: { type: Boolean, required: true },
    status: {
      type: String,
      enum: PRODUCT_STATUSES,
      default: "active",
    },
    featureIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "Feature" }],
      default: [],
    },
    deletedAt: { type: Date, default: null },
    images: { type: [String], default: [] },
    minQuantity: { type: Number, required: true, default: 1, min: 1 },
    maxQuantity: { type: Number, required: true, default: 0, min: 0 },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    // 상품 종류로 하위 모델을 식별한다.
    discriminatorKey: "productType",
  },
);

// 공개 상품 목록 cursor 페이징(listPublicProducts) 전용 — equality 필드
// (deletedAt/status/category)를 앞에, 정렬 필드(isFeatured/priority/createdAt/_id)를
// 뒤에 두는 순서를 따른다(mongoose 공식 문서 compound index 가이드). subCategory는
// 쿼리에 있을 때만 equality로 쓰여 아래 index만으로는 커버되지 않아, subCategory
// 포함/미포함 두 쿼리 모양을 각각 커버하는 index 두 개를 둔다(order.ts가 이미
// 같은 방식으로 쿼리 모양별 index를 여러 개 두고 있다).
productDocumentSchema.index({
  deletedAt: 1,
  status: 1,
  category: 1,
  isFeatured: -1,
  priority: -1,
  createdAt: -1,
  _id: -1,
});
productDocumentSchema.index({
  deletedAt: 1,
  status: 1,
  category: 1,
  subCategory: 1,
  isFeatured: -1,
  priority: -1,
  createdAt: -1,
  _id: -1,
});

// 관리자 상품 목록 cursor 페이징(listAdminProducts) 전용 — active(deletedAt:null)
// /deleted(deletedAt:{$ne:null}) 두 view 모두 deletedAt이 leading field라 index 하나로
// 커버된다(order.ts/user.ts와 동일하게 admin cursor 정렬을 인덱스로 전부
// 커버하는 패턴).
productDocumentSchema.index({ deletedAt: 1, createdAt: -1, _id: -1 });

// 관리자 상품 목록의 status/type(isPremium|isFeatured) 필터 전용 — 위 admin cursor
// index와 동일하게 equality 필드(deletedAt + 필터 1개)를 앞에, 기본 정렬(createdAt/_id)을
// 뒤에 둔다. 세 인덱스는 필터 1개짜리 조회만 커버한다 — status+type을 동시에 거는
// 조합은 이번 스코프 밖(#389에 그런 UI 없음)이라 만들지 않는다.
// status 인덱스는 Home 신상품 섹션(listNewProducts)도 쓴다.
productDocumentSchema.index({
  deletedAt: 1,
  status: 1,
  createdAt: -1,
  _id: -1,
});
productDocumentSchema.index({
  deletedAt: 1,
  isPremium: 1,
  createdAt: -1,
  _id: -1,
});
productDocumentSchema.index({
  deletedAt: 1,
  isFeatured: 1,
  createdAt: -1,
  _id: -1,
});

// 기능-상품 연결 목록(listAdminFeatureProductBindings)의 attached 필터 전용.
// featureIds가 multikey라 같은 index에 array 필드는 이것 하나까지만 둘 수 있다
// (MongoDB 제약) — isPremium/deletedAt은 scalar라 함께 둬도 문제없다.
productDocumentSchema.index({
  isPremium: 1,
  deletedAt: 1,
  featureIds: 1,
  createdAt: -1,
  _id: -1,
});

// Home 인기 상품 섹션(listPopularProducts) 전용 — deletedAt/status는 equality,
// likesCount는 $gt 필터와 정렬을 겸하고, 나머지는 정렬 전용 필드다(위 공개 목록
// index들과 동일하게 equality → range/sort → 나머지 sort 순서를 따른다).
productDocumentSchema.index({
  deletedAt: 1,
  status: 1,
  likesCount: -1,
  isFeatured: -1,
  priority: -1,
  createdAt: -1,
  _id: -1,
});

// HMR 시 중복 등록을 막고 쿼리 오버로드가 충돌하지 않도록 기존 모델의 타입을 명시한다.
const ProductModel =
  (mongoose.models.Product as Model<ProductDocument>) ||
  model<ProductDocument>("Product", productDocumentSchema);

const mobileInvitationProductDocumentSchema =
  new Schema<MobileInvitationProductDocument>({
    previewUrl: { type: String },
    theme: { type: String, enum: MOBILE_INVITATION_THEMES, default: "default" },
  });

// HMR 때 같은 productType 값으로 discriminator를 중복 등록하지 않도록 기존 모델을 재사용한다.
const MobileInvitationProductModel =
  (ProductModel.discriminators
    ?.digital as Model<MobileInvitationProductDocument>) ||
  ProductModel.discriminator<MobileInvitationProductDocument>(
    "digital",
    mobileInvitationProductDocumentSchema,
  );

export {
  SUB_CATEGORY_MAP,
  ProductModel,
  MobileInvitationProductModel,
  type Status,
  type ProductDb,
  type ProductDocument,
  type MobileInvitationProductDocument,
};
