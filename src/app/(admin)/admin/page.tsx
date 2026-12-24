export const dynamic = "force-dynamic";

import { DollarSign, Package, ShoppingCart, Users } from "lucide-react";
import { verifySession } from "@/server/data/auth";
import { getDashboardStatsService } from "@/server/data/dashboard";
import { DashboardStatCard } from "./_components/DashboardStatCard";
import { RecentOrdersCard } from "./_components/RecentOrdersCard";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { AdminPageHeader } from "./_components/AdminPageHeader";
import { formatSignedPercent } from "./_utils/percent";
import { formatPriceWithComma } from "@/domain/price";

export default async function AdminDashboard() {
  await verifySession("ADMIN");
  const stats = await getDashboardStatsService();

  const revenueTrend = formatSignedPercent(
    stats.revenueThisMonth,
    stats.revenuePreviousMonth,
  );
  const paidOrderTrend = formatSignedPercent(
    stats.paidOrderCountThisMonth,
    stats.paidOrderCountPreviousMonth,
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.dashboard]}
        description="모바일 청첩장 관리자 대시보드에 오신 것을 환영합니다."
      />
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <DashboardStatCard
          title="등록 상품"
          icon={Package}
          value={stats.totalProducts.toLocaleString()}
          description="삭제 제외 전체 상품"
          trend={
            stats.productsCreatedThisMonth > 0
              ? {
                  label: `+${stats.productsCreatedThisMonth}개 이번 달`,
                  direction: "up",
                }
              : null
          }
        />
        <DashboardStatCard
          title="총 매출"
          icon={DollarSign}
          value={`₩${formatPriceWithComma(stats.revenueThisMonth)}`}
          description="이번 달 결제 완료 기준"
          trend={
            revenueTrend && {
              label: `${revenueTrend.label} 지난 달 대비`,
              direction: revenueTrend.direction,
            }
          }
        />
        <DashboardStatCard
          title="결제 주문"
          icon={ShoppingCart}
          value={stats.paidOrderCountThisMonth.toLocaleString()}
          description="이번 달 결제 완료 주문"
          trend={
            paidOrderTrend && {
              label: `${paidOrderTrend.label} 지난 달 대비`,
              direction: paidOrderTrend.direction,
            }
          }
        />
        <DashboardStatCard
          title="활동 회원"
          icon={Users}
          value={stats.totalUsers.toLocaleString()}
          description="탈퇴 제외 가입 회원"
          trend={
            stats.usersCreatedThisMonth > 0
              ? {
                  label: `+${stats.usersCreatedThisMonth}명 이번 달`,
                  direction: "up",
                }
              : null
          }
        />
      </section>

      <RecentOrdersCard orders={stats.recentOrders} />
    </div>
  );
}
