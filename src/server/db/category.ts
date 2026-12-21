import "server-only";
import type { Model, Types } from "mongoose";
import mongoose, { Schema } from "mongoose";

interface CategoryDocument {
  _id: Types.ObjectId;
  key: string;
  slug: string;
  label: string;
  parentId: Types.ObjectId | null;
}

const categoryDocumentSchema = new Schema<CategoryDocument>(
  {
    key: { type: String, required: true, unique: true, immutable: true },
    slug: { type: String, required: true },
    label: { type: String, required: true },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
      validate: {
        async validator(
          this:
            | mongoose.HydratedDocument<CategoryDocument>
            | mongoose.Query<unknown, CategoryDocument>,
          parentId: Types.ObjectId | null,
        ): Promise<boolean> {
          if (parentId === null) return true;
          const ids =
            this instanceof mongoose.Query
              ? await CategoryModel.distinct("_id", this.getFilter())
              : [this._id];
          if (ids.some((id) => parentId.equals(id))) return false;
          if (!(await CategoryModel.exists({ _id: parentId, parentId: null })))
            return false;
          // 자식이 있는 대분류를 내리면 기존 소분류가 3단계가 된다.
          return !(await CategoryModel.exists({ parentId: { $in: ids } }));
        },
        message:
          "소분류의 부모는 다른 대분류여야 하며 소분류는 자식을 가질 수 없습니다.",
      },
    },
  },
  { strict: "throw" },
);

function rejectReplacement() {
  throw new Error("분류 key는 immutable이므로 문서 교체를 허용하지 않습니다.");
}

function ensureImmutableKey(update: object | null, overwriteImmutable = false) {
  if (Array.isArray(update)) {
    throw new Error(
      "분류 key는 immutable이므로 파이프라인 갱신을 허용하지 않습니다.",
    );
  }
  const changesKey = Object.entries(update ?? {}).some(([operator, fields]) => {
    if (!operator.startsWith("$")) return operator === "key";
    if (operator === "$setOnInsert" || !fields || typeof fields !== "object")
      return false;
    return (
      Object.hasOwn(fields, "key") ||
      (operator === "$rename" && Object.values(fields).includes("key"))
    );
  });
  if (overwriteImmutable || changesKey) {
    throw new Error("분류 key는 immutable이므로 변경할 수 없습니다.");
  }
}

categoryDocumentSchema.pre(
  ["replaceOne", "findOneAndReplace"],
  rejectReplacement,
);

categoryDocumentSchema.pre(
  ["updateOne", "updateMany", "findOneAndUpdate"],
  function () {
    ensureImmutableKey(
      this.getUpdate(),
      this.mongooseOptions().overwriteImmutable,
    );
    this.mongooseOptions({ ...this.mongooseOptions(), strict: "throw" });
  },
);

// bulkWrite는 개별 쿼리 미들웨어를 거치지 않으므로 쓰기 전에 전체 작업을 검사한다.
categoryDocumentSchema.pre("bulkWrite", function (next, operations) {
  for (const operation of operations) {
    if ("replaceOne" in operation) rejectReplacement();
    const change =
      "updateOne" in operation
        ? operation.updateOne
        : "updateMany" in operation
          ? operation.updateMany
          : null;
    if (change) ensureImmutableKey(change.update, change.overwriteImmutable);
  }
  next();
});

categoryDocumentSchema.index({ parentId: 1, slug: 1 }, { unique: true });

const CategoryModel: Model<CategoryDocument> =
  mongoose.models.Category ||
  mongoose.model<CategoryDocument>("Category", categoryDocumentSchema);

export { CategoryModel, type CategoryDocument };
