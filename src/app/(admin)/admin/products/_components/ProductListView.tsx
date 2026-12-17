"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

import { ADMIN_PRODUCT_SOFT_DELETED_VALUES } from "@/core/domain/product";
import { parseOffsetListQuery } from "@/core/utils/offset-list-query";

interface ProductListViewProps {
  active: ReactNode;
  trash: ReactNode;
}

const ProductListView = ({ active, trash }: ProductListViewProps) => {
  const searchParams = useSearchParams();
  const { params } = parseOffsetListQuery(searchParams, {
    sortKeys: [],
    params: { softDeleted: ADMIN_PRODUCT_SOFT_DELETED_VALUES },
  });
  return params.softDeleted === "true" ? trash : active;
};

export { ProductListView };
