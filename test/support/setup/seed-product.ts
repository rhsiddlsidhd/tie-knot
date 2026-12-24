import mongoose from "mongoose";

import { MOBILE_INVITATION_CATEGORY } from "@/domain/product-category";
import {
  MobileInvitationProductModel,
  ProductModel,
} from "@/server/db/product";
import type { buildProductInput } from "../factories/build-product-input";

// 권한 검사를 거치지 않고 테스트의 초기 상품 상태를 DB에 직접 만든다.
const insertProduct = async (input: ReturnType<typeof buildProductInput>) => {
  const document = { ...input, status: input.status ?? "active" };
  if (input.category === MOBILE_INVITATION_CATEGORY)
    await new MobileInvitationProductModel(document).save();
  // create()는 전용 모델이 없는 실물 카테고리를 거부한다.
  else await new ProductModel(document).save();
};

const softDeleteProduct = async (productId: string) => {
  await ProductModel.updateOne(
    { _id: productId },
    { status: "deleted", deletedAt: new Date("2026-01-01T00:00:00.000Z") },
  );
};

const addProductLike = async (productId: string, userId: string) => {
  await ProductModel.updateOne(
    { _id: productId },
    {
      $push: { likes: new mongoose.Types.ObjectId(userId) },
      $inc: { likesCount: 1 },
    },
  );
};

export { addProductLike, insertProduct, softDeleteProduct };
