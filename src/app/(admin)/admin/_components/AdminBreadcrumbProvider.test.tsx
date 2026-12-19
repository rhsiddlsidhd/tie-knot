import { useContext, useEffect } from "react";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { SidebarProvider } from "@/ui/components/ui/sidebar";
import {
  AdminBreadcrumbProvider,
  BreadcrumbLabelContext,
} from "./AdminBreadcrumbProvider";

const Detail = (): null => {
  const setLabel = useContext(BreadcrumbLabelContext);
  useEffect(() => {
    setLabel("상세");
    return () => setLabel(null);
  }, [setLabel]);
  return null;
};

it("페이지를 떠나면 추가 항목을 지우고 원래 경로만 표시한다", () => {
  const view = (showDetail: boolean) => (
    <SidebarProvider isMobile={false}>
      <AdminBreadcrumbProvider pathname="/admin/products">
        {showDetail && <Detail />}
      </AdminBreadcrumbProvider>
    </SidebarProvider>
  );
  const { rerender } = render(view(true));
  expect(screen.getByRole("navigation")).toHaveTextContent(/^상품 목록상세$/);
  rerender(view(false));
  expect(screen.getByRole("navigation")).toHaveTextContent(/^상품 목록$/);
});
