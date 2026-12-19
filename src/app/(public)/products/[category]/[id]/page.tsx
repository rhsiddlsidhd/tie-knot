export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { ProductSummarySection } from "./_components/ProductSummarySection";
import { ProductFeatures } from "./_components/ProductFeatures";
import { ProductViewTracker } from "./_components/ProductViewTracker";
import { ReviewsSection } from "./_components/ReviewsSection";
import { getAuth } from "@/server/data/auth";
import { getPremiumFeatureService } from "@/server/data/premium-feature";
import { getProductReviewsPageService } from "@/server/data/review";
import { getProductService } from "@/server/data/product";
import { productReviewListRequestSchema } from "@/domain/schemas/product-review-list";
import { validateAndFlatten } from "@/lib/validate-and-flatten";

import { notFound } from "next/navigation";

const resolveReviewQuery = (
  searchParams: Record<string, string | string[] | undefined>,
) => {
  const parsed = validateAndFlatten(productReviewListRequestSchema, {
    sort: typeof searchParams.sort === "string" ? searchParams.sort : null,
    reviewCursor:
      typeof searchParams.reviewCursor === "string"
        ? searchParams.reviewCursor
        : null,
  });

  return parsed.success ? parsed.data : {};
};

// page와 같은 getProductService(id) 호출이라 cache()로 한 렌더 패스에 한 번만 조회된다.
// openGraph/twitter는 상위 값을 통째로 대체(얕은 병합)하므로 공통 필드까지 다시 적는다.
const generateMetadata = async ({
  params,
}: {
  params: Promise<{ category: string; id: string }>;
}): Promise<Metadata> => {
  const { id } = await params;

  const product = await getProductService(id);

  // 존재하지 않는 상품의 404는 page가 처리한다.
  if (!product) return {};

  return {
    title: product.title,
    description: product.description,
    openGraph: {
      title: product.title,
      description: product.description,
      images: [product.thumbnail],
      siteName: "Tie Knot",
      type: "website",
      locale: "ko_KR",
    },
    twitter: {
      card: "summary_large_image",
      title: product.title,
      description: product.description,
      images: [product.thumbnail],
    },
  };
};

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;

  const product = await getProductService(id);

  if (!product) notFound();
  const options = await getPremiumFeatureService(product.featureIds);

  const { sort = "LATEST", reviewCursor } = resolveReviewQuery(
    await searchParams,
  );
  const session = await getAuth();
  const reviews = await getProductReviewsPageService({
    productId: product._id,
    sort,
    ...(reviewCursor !== undefined ? { cursor: reviewCursor } : {}),
    ...(session ? { viewerUserId: session.userId } : {}),
  });

  return (
    <main className="bg-background min-h-screen">
      <ProductViewTracker productId={product._id} />
      <div className="container mx-auto px-4 pt-24 pb-16">
        <div className="mx-auto max-w-4xl">
          <ProductSummarySection product={product} options={options} />
          <ProductFeatures options={options} images={product.images} />
          <ReviewsSection reviews={reviews} sort={sort} />
        </div>
      </div>
    </main>
  );
}

export { generateMetadata };
