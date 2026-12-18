export const dynamic = "force-dynamic";

import { verifySession } from "@/services/auth";
import { AdminReviewsTable } from "./_components/AdminReviewsTable";

const ReviewsPage = async () => {
  await verifySession("ADMIN");

  return <AdminReviewsTable />;
};

export default ReviewsPage;
