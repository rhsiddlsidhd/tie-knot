import type { Product } from "@/core/domain/product";
import type { PremiumFeature } from "@/core/domain/premium-feature";
import type { ReviewListPage, ReviewSortType } from "@/core/domain/review";
import { ProductSummarySection } from "./ProductSummarySection";
import { ProductFeatures } from "./ProductFeatures";
import { ProductViewTracker } from "./ProductViewTracker";
import { ReviewsSection } from "./ReviewsSection";

interface ProductDetailTemplateProps {
  product: Product;
  options: PremiumFeature[];
  reviews: ReviewListPage;
  sort: ReviewSortType;
}

const ProductDetailTemplate = ({
  product,
  options,
  reviews,
  sort,
}: ProductDetailTemplateProps) => {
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
};

export { ProductDetailTemplate };
