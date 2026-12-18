export const dynamic = "force-dynamic";

import { verifySession } from "@/services/auth";
import { NAVIGATION_LABEL_BY_HREF } from "@/core/domain/navigation";
import { ROUTES } from "@/core/domain/routes";
import { ListPage } from "@/ui/components/templates/ListPage";
import { AdminReviewsTable } from "./_components/AdminReviewsTable";

const ReviewsPage = async () => {
  await verifySession("ADMIN");

  return (
    <ListPage title={NAVIGATION_LABEL_BY_HREF[ROUTES.admin.reviews]}>
      <AdminReviewsTable />
    </ListPage>
  );
};

export default ReviewsPage;
