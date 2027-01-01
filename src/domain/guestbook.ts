import type { CursorList } from "./cursor";

interface GuestbookEntry {
  id: string;
  author: string;
  message: string;
  isPrivate: boolean;
  createdAt: Date;
}

type GuestbookEntryList = CursorList<GuestbookEntry>;

export { type GuestbookEntry, type GuestbookEntryList };
