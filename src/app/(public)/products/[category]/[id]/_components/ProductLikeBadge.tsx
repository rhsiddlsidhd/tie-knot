"use client";

import React, { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/ui/components/ui/badge";
import { cn } from "@/lib/cn";
import { toggleProductLikeAction } from "@/server/actions/toggle-product-like-action";
import { useAuth } from "@/client/hooks/useAuth";
interface ProductLikeBadgeProps {
  productId: string;
  isLiked: boolean;
  likesCount: number;
  showCount?: boolean;
  className?: string;
}

const ProductLikeBadge = ({
  productId,
  isLiked,
  likesCount,
  showCount = false,
  className,
}: ProductLikeBadgeProps) => {
  const { session } = useAuth();
  const [like, setLike] = useState({ isLiked, likesCount });
  const [, startTransition] = useTransition();

  const updateProductLike = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!session) {
      toast.error("좋아요를 누르려면 로그인이 필요합니다.");
      return;
    }

    const previousLike = like;

    // Optimistic update
    setLike((prev) => ({
      isLiked: !prev.isLiked,
      likesCount: prev.likesCount + (prev.isLiked ? -1 : 1),
    }));

    startTransition(async () => {
      const result = await toggleProductLikeAction(productId);

      if (result.success === false) {
        setLike(previousLike);
        toast.error(result.error.message);
      }
    });
  };

  return (
    <Badge
      onClick={updateProductLike}
      variant="outline"
      className={cn(
        "cursor-pointer gap-1 bg-white/80 backdrop-blur-sm transition-colors hover:bg-white",
        showCount ? "px-2 py-1" : "aspect-square p-1.5",
        className,
      )}
    >
      <Heart
        className={cn(
          "h-4 w-4 transition-colors",
          like.isLiked ? "fill-red-500 text-red-500" : "text-muted-foreground",
        )}
      />
      {showCount && (
        <span
          className={cn(
            "text-xs font-bold",
            like.isLiked ? "text-red-500" : "text-muted-foreground",
          )}
        >
          {like.likesCount}
        </span>
      )}
    </Badge>
  );
};

export { ProductLikeBadge };
