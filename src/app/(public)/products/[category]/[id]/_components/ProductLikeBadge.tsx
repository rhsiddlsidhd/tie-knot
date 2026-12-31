"use client";

import useSWR from "swr";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/ui/components/ui/badge";
import { cn } from "@/lib/cn";
import { toErrorPayload } from "@/domain/error";
import type { ProductLike } from "@/domain/product";
import { toggleProductLikeAction } from "@/server/actions/toggle-product-like-action";
import { fetcher } from "@/client/fetcher";
import { useAuth } from "@/client/hooks/useAuth";
interface ProductLikeBadgeProps {
  productId: string;
  className?: string;
}

const ProductLikeBadge = ({ productId, className }: ProductLikeBadgeProps) => {
  const { session, isLoading, isError } = useAuth();
  // 회원이 바뀌었을 때 이전 회원의 값이 캐시에서 나오지 않게 회원 ID를 키에 넣는다.
  const { data: like, mutate } = useSWR(
    session ? [`/api/products/${productId}/like`, session.userId] : null,
    ([url]) => fetcher<ProductLike>(url),
  );
  const isLiked = like?.isLiked ?? false;
  // 상태를 모른 채 누르면 화면과 서버의 결과가 반대가 된다.
  const isLikeUnknown = isLoading || isError || (session !== null && !like);

  const toggleLike = async () => {
    if (!session) {
      toast.error("좋아요를 누르려면 로그인이 필요합니다.");
      return;
    }

    const nextLike: ProductLike = { isLiked: !isLiked };

    try {
      // 실패하면 SWR이 이전 값으로 되돌리고, 성공과 실패 모두 서버 값을 다시 조회한다.
      await mutate(
        async () => {
          const result = await toggleProductLikeAction(productId);
          if (result.success === false) throw result.error;
          return nextLike;
        },
        { optimisticData: nextLike },
      );
    } catch (error) {
      toast.error(toErrorPayload(error).message);
    }
  };

  return (
    <Badge
      asChild
      variant="outline"
      className={cn(
        "aspect-square cursor-pointer gap-1 bg-white/80 p-1.5 backdrop-blur-sm transition-colors hover:bg-white disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
    >
      <button
        type="button"
        aria-label="좋아요"
        aria-pressed={isLiked}
        disabled={isLikeUnknown}
        onClick={toggleLike}
      >
        <Heart
          className={cn(
            "h-4 w-4 transition-colors",
            isLiked ? "fill-red-500 text-red-500" : "text-muted-foreground",
          )}
        />
      </button>
    </Badge>
  );
};

export { ProductLikeBadge };
