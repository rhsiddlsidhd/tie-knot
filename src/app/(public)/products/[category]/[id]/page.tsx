import type { Metadata } from "next";
import { ProductSummarySection } from "./_components/ProductSummarySection";
import { ProductFeatures } from "./_components/ProductFeatures";
import { ProductViewTracker } from "./_components/ProductViewTracker";
import { ReviewsSection } from "./_components/ReviewsSection";
import { listProductReviews } from "@/server/data/review";
import { findProduct } from "@/server/data/product";

import { notFound } from "next/navigation";

export const revalidate = 600;

// 빈 배열이라도 있어야 요청마다 렌더링하지 않고 첫 방문 때 만든 HTML을 재사용한다.
const generateStaticParams = () => [];

// 상품 DB 조회는 page와 cache()로 공유해 한 렌더 패스에 한 번만 실행된다.
// openGraph/twitter는 상위 값을 통째로 대체(얕은 병합)하므로 공통 필드까지 다시 적는다.
const generateMetadata = async ({
  params,
}: {
  params: Promise<{ category: string; id: string }>;
}): Promise<Metadata> => {
  const { id } = await params;

  const product = await findProduct(id);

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
}: {
  params: Promise<{ category: string; id: string }>;
}) {
  const { id } = await params;

  const product = await findProduct(id);

  if (!product) notFound();

  const firstReviews = await listProductReviews({ productId: product.id });

  return (
    <div className="bg-background min-h-screen">
      <ProductViewTracker productId={product.id} />
      <div className="container mx-auto px-4 pt-8 pb-16">
        <div className="mx-auto max-w-4xl">
          <ProductSummarySection product={product} />
          <ProductFeatures images={product.images} />
          <ReviewsSection productId={product.id} firstReviews={firstReviews} />
        </div>
      </div>
    </div>
  );
}

export { generateMetadata, generateStaticParams };
