import mongoose from "mongoose";

import { resolveProductType } from "@/domain/product-type";
import {
  MobileInvitationProductModel,
  ProductModel,
} from "@/server/db/product";
import type { buildProductInput } from "../factories/build-product-input";

// 권한 검사를 거치지 않고 테스트의 초기 상품 상태를 DB에 직접 만든다.
const insertProduct = async (input: ReturnType<typeof buildProductInput>) => {
  const productType = resolveProductType(input.category);
  const document = { ...input, productType, status: input.status ?? "active" };
  if (productType === "digital")
    await new MobileInvitationProductModel(document).save();
  // create()는 전용 모델이 없는 실물 상품을 거부한다.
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
