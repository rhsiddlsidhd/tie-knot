export const dynamic = "force-dynamic";

import { verifySession } from "@/services/auth";
import { ListPage } from "@/ui/components/templates/ListPage";
import { AdminReviewsTable } from "./_components/AdminReviewsTable";

const ReviewsPage = async () => {
  await verifySession("ADMIN");

  return (
    <ListPage title="리뷰 관리">
      <AdminReviewsTable />
    </ListPage>
  );
};

export default ReviewsPage;
