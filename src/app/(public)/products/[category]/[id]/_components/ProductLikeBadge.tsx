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
  productLikes: string[];
  showCount?: boolean;
  className?: string;
}

const ProductLikeBadge = ({
  productId,
  productLikes,
  showCount = false,
  className,
}: ProductLikeBadgeProps) => {
  const { session } = useAuth();
  const userId = session?.userId ?? null;
  const [localLikes, setLocalLikes] = useState<string[]>(productLikes);
  const [, startTransition] = useTransition();
  const isLiked = userId ? localLikes.includes(userId) : false;

  const updateProductLike = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!userId) {
      toast.error("좋아요를 누르려면 로그인이 필요합니다.");
      return;
    }

    const previousLikes = localLikes;

    // Optimistic update
    setLocalLikes((prev) =>
      isLiked ? prev.filter((id) => id !== userId) : [...prev, userId],
    );

    startTransition(async () => {
      const result = await toggleProductLikeAction(productId);

      if (result.success === false) {
        setLocalLikes(previousLikes);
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
          isLiked ? "fill-red-500 text-red-500" : "text-muted-foreground",
        )}
      />
      {showCount && (
        <span
          className={cn(
            "text-xs font-bold",
            isLiked ? "text-red-500" : "text-muted-foreground",
          )}
        >
          {localLikes.length}
        </span>
      )}
    </Badge>
  );
};

export { ProductLikeBadge };
