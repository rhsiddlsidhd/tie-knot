import "server-only";
import { GuestbookModel } from "@/server/db/guestbook";
import { MobileInvitationModel } from "@/server/db/mobile-invitation";
import type { CreateGuestbookInput } from "@/domain/schemas/guestbook";
import { dbConnect } from "@/server/db/connect";
import type { GuestbookEntryList } from "@/domain/guestbook";
import { AppError } from "@/domain/error";
import { DEFAULT_PAGE_SIZE, decodeCursor, encodeCursor } from "@/domain/cursor";
import { comparePasswords, hashPassword } from "@/server/data/password";

import mongoose from "mongoose";

const createGuestbookEntry = async (
  data: CreateGuestbookInput,
): Promise<void> => {
  await dbConnect();

  const invitation = await MobileInvitationModel.findOne({
    publicKey: data.publicKey,
    status: "published",
  }).lean();
  if (!invitation)
    throw new AppError("NOT_FOUND", "청첩장을 찾을 수 없습니다.");
  const entry = {
    author: data.author,
    password: await hashPassword(data.password),
    message: data.message,
    isPrivate: data.isPrivate,
  };
  await GuestbookModel.create({
    ...entry,
    mobileInvitationId: invitation._id,
  }).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "방명록 등록에 실패했습니다.",
    );
  });
};

const listGuestbookEntries = async (
  publicKey: string,
  { cursor, viewerUserId }: { cursor?: string; viewerUserId?: string } = {},
): Promise<GuestbookEntryList> => {
  await dbConnect();

  const invitation = await MobileInvitationModel.findOne({ publicKey })
    .select("_id userId status")
    .lean();
  if (!invitation) return { items: [], nextCursor: null };

  const isOwner = viewerUserId === invitation.userId.toString();
  if (!isOwner && invitation.status !== "published")
    return { items: [], nextCursor: null };

  const filter: Record<string, unknown> = {
    mobileInvitationId: invitation._id,
    ...(isOwner ? {} : { isPrivate: false }),
  };

  if (cursor) {
    const decoded = decodeCursor(cursor);
    if (!decoded) throw new AppError("VALIDATION", "잘못된 페이지 커서입니다.");
    filter.$or = [
      { createdAt: { $lt: decoded.createdAt } },
      {
        createdAt: decoded.createdAt,
        _id: { $lt: new mongoose.Types.ObjectId(decoded.id) },
      },
    ];
  }

  const found = await GuestbookModel.find(filter)
    .select("-__v -password -updatedAt")
    .sort({ createdAt: -1, _id: -1 })
    .limit(DEFAULT_PAGE_SIZE + 1)
    .lean()
    .catch((err) => {
      throw new AppError(
        "INTERNAL",
        err instanceof Error ? err.message : "방명록 조회에 실패했습니다.",
      );
    });

  const hasMore = found.length > DEFAULT_PAGE_SIZE;
  const items = hasMore ? found.slice(0, DEFAULT_PAGE_SIZE) : found;
  const last = items.at(-1);

  return {
    items: items.map((guestbook) => ({
      id: guestbook._id.toString(),
      author: guestbook.author,
      message: guestbook.message,
      isPrivate: guestbook.isPrivate,
      createdAt: guestbook.createdAt,
    })),
    nextCursor:
      hasMore && last
        ? encodeCursor({ createdAt: last.createdAt, id: last._id.toString() })
        : null,
  };
};

const deleteGuestbookEntry = async ({
  guestbookId,
  password,
}: {
  guestbookId: string;
  password: string;
}): Promise<void> => {
  await dbConnect();

  const guestbook = mongoose.isObjectIdOrHexString(guestbookId)
    ? await GuestbookModel.findById(guestbookId).select("password").lean()
    : null;
  if (!guestbook) {
    throw new AppError("NOT_FOUND", "해당 게시글을 찾을 수 없습니다.");
  }
  if (!(await comparePasswords(password, guestbook.password))) {
    throw new AppError("UNAUTHENTICATED", "비밀번호가 일치하지 않습니다.");
  }
  const { deletedCount } = await GuestbookModel.deleteOne({
    _id: guestbookId,
  });
  if (deletedCount === 0) {
    throw new AppError("INTERNAL", "게시글 삭제에 실패했습니다.");
  }
};

export { createGuestbookEntry, deleteGuestbookEntry, listGuestbookEntries };
