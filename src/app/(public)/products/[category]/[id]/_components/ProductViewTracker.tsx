"use client";

import { useEffect, useTransition } from "react";
import { incrementProductViewsAction } from "@/server/actions/increment-product-views-action";

interface ProductViewTrackerProps {
  productId: string;
}

const ProductViewTracker = ({ productId }: ProductViewTrackerProps): null => {
  const [, startTransition] = useTransition();

  useEffect(() => {
    const trackView = async (): Promise<void> => {
      await incrementProductViewsAction(productId);
    };
    startTransition(() => {
      trackView();
    });
  }, [productId, startTransition]);

  return null;
};

export { ProductViewTracker };
