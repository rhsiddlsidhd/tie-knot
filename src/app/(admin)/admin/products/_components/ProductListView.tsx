"use client";

import { useSearchParams } from "next/navigation";
import { useContext, useLayoutEffect, type ReactNode } from "react";
import { BreadcrumbLabelContext } from "../../_components/AdminBreadcrumbProvider";

import { ADMIN_PRODUCT_SOFT_DELETED_VALUES } from "@/domain/product";
import { parseOffsetListQuery } from "@/lib/offset-list-query";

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
  const isTrash = params.softDeleted === "true";
  const setLabel = useContext(BreadcrumbLabelContext);
  useLayoutEffect(() => {
    if (!isTrash) return;
    setLabel("휴지통");
    return () => setLabel(null);
  }, [isTrash, setLabel]);
  return isTrash ? trash : active;
};

export { ProductListView };
