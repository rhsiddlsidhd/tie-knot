import type { BaseUser, UserDocument } from "@/models/user.model";
import { nextUserSequence } from "../setup/input-sequence";

type UserDocumentInput = BaseUser & Pick<UserDocument, "role" | "deletedAt">;

const buildUserInput = (overrides?: Partial<BaseUser>): BaseUser => ({
  email: `user-${nextUserSequence()}@example.com`,
  name: "홍길동",
  phone: "010-1234-5678",
  password: "pw1234!",
  ...overrides,
});

const buildUserDocumentInput = (
  overrides?: Partial<UserDocumentInput>,
): UserDocumentInput => ({
  ...buildUserInput(),
  password: "hashed-password",
  role: "USER",
  deletedAt: null,
  ...overrides,
});

export { buildUserInput, buildUserDocumentInput };
