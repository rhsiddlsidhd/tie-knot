import { definedFields } from "@/lib/defined-fields";
import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import type { AdminUserListPage } from "@/domain/user";
import { routeError, routeSuccess } from "@/server/http/response";
import { AppError } from "@/domain/error";
import { adminUserListRequestSchema } from "@/domain/schemas/admin-user-list";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { requireAdmin } from "@/server/data/auth";
import { getAdminUsersPageService } from "@/server/data/user";

const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<AdminUserListPage>> => {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const parsed = validateAndFlatten(adminUserListRequestSchema, {
      page: searchParams.get("page"),
      limit: searchParams.get("limit"),
      q: searchParams.get("q"),
      role: searchParams.get("role"),
      status: searchParams.get("status"),
      sort: searchParams.get("sort"),
      direction: searchParams.get("direction"),
    });
    if (!parsed.success) {
      throw new AppError("VALIDATION", "요청 값을 확인해주세요.", parsed.error);
    }
    return routeSuccess(
      await getAdminUsersPageService(definedFields(parsed.data)),
    );
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
