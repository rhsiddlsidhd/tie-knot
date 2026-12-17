"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

interface ProductListViewProps {
  active: ReactNode;
  trash: ReactNode;
}

const ProductListView = ({ active, trash }: ProductListViewProps) => {
  const searchParams = useSearchParams();
  return searchParams.get("softDeleted") === "true" ? trash : active;
};

export { ProductListView };
