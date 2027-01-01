import type { ApiRouteResponse } from "@/server/http/response";
import { routeSuccess, routeError } from "@/server/http/response";
import type { GuestbookEntryList } from "@/domain/guestbook";
import { AppError } from "@/domain/error";
import { listGuestbookEntries } from "@/server/data/guestbook";
import { getAuth } from "@/server/data/auth";
import type { GuestbookListResponse } from "@/domain/schemas/guestbook";
import type { NextRequest } from "next/server";

// listGuestbookEntries가 이미 password/__v/updatedAt은 select에서 제외한다 —
// 여기선 응답 계약(GuestbookListResponse)에 맞춰 createdAt만 ISO 문자열로 명시 변환한다.
const toGuestbookListResponse = (
  guestbookEntryList: GuestbookEntryList,
): GuestbookListResponse => {
  return {
    items: guestbookEntryList.items.map(
      ({ id, author, message, isPrivate, createdAt }) => ({
        id,
        author,
        message,
        isPrivate,
        createdAt: new Date(createdAt).toISOString(),
      }),
    ),
    nextCursor: guestbookEntryList.nextCursor,
  };
};

const GET = async (
  req: NextRequest,
): Promise<ApiRouteResponse<GuestbookListResponse>> => {
  try {
    const publicKey = req.nextUrl.searchParams.get("publicKey");
    if (!publicKey) throw new AppError("VALIDATION", "publicKey가 필요합니다.");
    const cursor = req.nextUrl.searchParams.get("cursor") ?? undefined;

    const auth = await getAuth();
    const guestbookEntryList = await listGuestbookEntries(publicKey, {
      ...(cursor !== undefined ? { cursor } : {}),
      ...(auth ? { viewerUserId: auth.userId } : {}),
    });
    return routeSuccess(toGuestbookListResponse(guestbookEntryList));
  } catch (e) {
    return routeError(e);
  }
};

export { GET };
