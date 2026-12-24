import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import type { AdminUserList } from "@/domain/user";
import { routeError, routeSuccess } from "@/server/http/response";
import { AppError } from "@/domain/error";
import { safeParseAdminUserListQuery } from "@/domain/schemas/admin-user-list";
import { requireAdmin } from "@/server/data/auth";
import { listAdminUsers } from "@/server/data/user";

const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<AdminUserList>> => {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const userListQueryResult = safeParseAdminUserListQuery(searchParams);
    if (!userListQueryResult.success) {
      throw new AppError(
        "VALIDATION",
        "요청 값을 확인해주세요.",
        userListQueryResult.error,
      );
    }
    const userListQuery = userListQueryResult.data;
    return routeSuccess(await listAdminUsers(userListQuery));
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
