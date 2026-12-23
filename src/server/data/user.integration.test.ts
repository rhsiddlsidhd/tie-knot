// @vitest-environment node
import "server-only";
import {
  assert,
  describe,
  it,
  expect,
  beforeEach,
  afterAll,
  vi,
  afterEach,
} from "vitest";
import mongoose from "mongoose";
import { dbConnect } from "@/server/db/connect";
import {
  buildUserInput,
  buildUserDocumentInput,
} from "@test/support/factories/user";
import { clearCollections } from "@test/support/setup/clear-collections";
import { AppError } from "@/domain/error";
import { UserModel } from "@/server/db/user";
import {
  createUser,
  checkEmailDuplicate,
  getUserEmail,
  getUserById,
  changePassword,
  signupUserService,
  requestPasswordResetService,
  listAdminUsers,
} from "@/server/data/user";
import { getCookie } from "@/server/data/cookie";
import { encrypt } from "@/server/data/jwt/encrypt";

// requireAdmin은 대체하지 않는다. 세션 입력(쿠키)만 제공한다.
vi.mock("@/server/data/cookie", () => ({ getCookie: vi.fn() }));

const sendEmailMock = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock("@/server/integrations/nodemailer/send-email", () => ({
  sendEmail: sendEmailMock,
}));

describe("user", () => {
  beforeEach(async () => {
    await dbConnect();
    await clearCollections();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe("createUser", () => {
    it("유저를 생성한다", async () => {
      const input = buildUserInput({ email: "new@example.com" });

      const created = await createUser(input);

      expect(created.email).toBe("new@example.com");
      const saved = await UserModel.findOne({ email: input.email });
      expect(saved).not.toBeNull();
    });
  });

  describe("signupUserService", () => {
    it("비밀번호를 해싱해 신규 유저를 생성한다", async () => {
      const input = buildUserInput();

      await signupUserService({ ...input, password: "pw1234!" });

      const saved = await UserModel.findOne({ email: input.email });
      expect(saved).not.toBeNull();
      expect(saved?.password).not.toBe("pw1234!");
    });

    it("중복 이메일이면 VALIDATION을 던진다", async () => {
      const input = buildUserInput();
      await UserModel.create(input);

      await expect(
        signupUserService({ ...input, password: "pw1234!" }),
      ).rejects.toMatchObject({ category: "VALIDATION" });
    });
  });

  describe("requestPasswordResetService", () => {
    afterEach(() => {
      vi.unstubAllEnvs();
      sendEmailMock.mockClear();
    });

    it("등록된 이메일이면 배포 환경 origin으로 시작하는 절대 링크를 메일로 보낸다", async () => {
      vi.stubEnv("APP_URL", "https://tie-knot-pi.vercel.app");
      const input = buildUserDocumentInput();
      await UserModel.create(input);

      await requestPasswordResetService(input.email);

      expect(sendEmailMock).toHaveBeenCalledOnce();
      expect(sendEmailMock).toHaveBeenCalledWith(
        expect.objectContaining({
          path: expect.stringMatching(
            /^https:\/\/tie-knot-pi\.vercel\.app\/change-password\?t=/,
          ),
        }),
      );
    });

    it("등록되지 않은 이메일이면 VALIDATION을 던진다", async () => {
      await expect(
        requestPasswordResetService("no-such-user@example.com"),
      ).rejects.toMatchObject({ category: "VALIDATION" });
    });

    it("APP_URL에 로컬 주소를 지정하면 해당 origin으로 시작하는 링크를 메일로 보낸다", async () => {
      vi.stubEnv("APP_URL", "http://localhost:3000");
      const input = buildUserDocumentInput();
      await UserModel.create(input);

      await requestPasswordResetService(input.email);

      expect(sendEmailMock).toHaveBeenCalledOnce();
      expect(sendEmailMock).toHaveBeenCalledWith(
        expect.objectContaining({
          path: expect.stringMatching(
            /^http:\/\/localhost:3000\/change-password\?t=/,
          ),
        }),
      );
    });

    describe("재요청 제한", () => {
      const NOW = new Date("2026-08-10T12:01:00.000+09:00");

      beforeEach(() => {
        vi.useFakeTimers({ toFake: ["Date"], now: NOW });
        vi.stubEnv("APP_URL", "https://tie-knot-pi.vercel.app");
      });

      afterEach(() => {
        vi.useRealTimers();
      });

      const createUserRequestedAt = async (requestedAt: string) => {
        const input = buildUserDocumentInput();
        const user = await UserModel.create(input);
        await UserModel.updateOne(
          { _id: user._id },
          { $set: { lastPasswordResetRequestedAt: new Date(requestedAt) } },
        );
        return input.email;
      };

      it.each([
        { label: "60초 1ms 전", requestedAt: "2026-08-10T12:00:00.001+09:00" },
        { label: "60초 정각", requestedAt: "2026-08-10T12:00:00.000+09:00" },
      ])(
        "마지막 요청 뒤 $label이면 거부하고 메일을 보내지 않는다",
        async ({ requestedAt }) => {
          const email = await createUserRequestedAt(requestedAt);

          await expect(
            requestPasswordResetService(email),
          ).rejects.toMatchObject({
            category: "VALIDATION",
            message: "잠시 후 다시 시도해주세요.",
          });
          expect(sendEmailMock).not.toHaveBeenCalled();
        },
      );

      it("마지막 요청 뒤 60초가 지나면 메일을 보내고 요청 시각을 갱신한다", async () => {
        const email = await createUserRequestedAt(
          "2026-08-10T11:59:59.999+09:00",
        );

        await requestPasswordResetService(email);

        expect(sendEmailMock).toHaveBeenCalledOnce();
        const saved = await UserModel.findOne({ email }).lean();
        expect(saved?.lastPasswordResetRequestedAt).toEqual(NOW);
      });
    });

    it("APP_URL이 없으면 INTERNAL을 던진다", async () => {
      vi.stubEnv("APP_URL", "");
      const input = buildUserDocumentInput();
      await UserModel.create(input);

      await expect(
        requestPasswordResetService(input.email),
      ).rejects.toMatchObject({
        category: "INTERNAL",
      });
    });
  });

  describe("checkEmailDuplicate", () => {
    it("이미 존재하는 이메일이면 true를 리턴한다", async () => {
      const input = buildUserDocumentInput();
      await UserModel.create(input);

      const result = await checkEmailDuplicate(input.email);

      expect(result).toBe(true);
    });

    it("존재하지 않는 이메일이면 false를 리턴한다", async () => {
      const result = await checkEmailDuplicate("no-such-user@example.com");

      expect(result).toBe(false);
    });
  });

  describe("getUserEmail", () => {
    it("name/phone이 일치하는 유저의 이메일을 리턴한다", async () => {
      const input = buildUserDocumentInput({ email: "lookup@example.com" });
      await UserModel.create(input);

      const email = await getUserEmail({
        name: input.name,
        phone: input.phone,
      });

      expect(email).toBe("lookup@example.com");
    });

    it.each([
      { field: "이름", input: { name: "홍길동", phone: "010-9999-9999" } },
      { field: "전화번호", input: { name: "김철수", phone: "010-1234-5678" } },
    ])("$field만 일치하면 AppError(NOT_FOUND)를 던진다", async ({ input }) => {
      await UserModel.create(
        buildUserDocumentInput({ name: "홍길동", phone: "010-1234-5678" }),
      );

      await expect(getUserEmail(input)).rejects.toMatchObject({
        category: "NOT_FOUND",
      });
    });

    it("일치하는 유저가 없으면 AppError(NOT_FOUND)를 던진다", async () => {
      await expect(
        getUserEmail({ name: "없는사람", phone: "010-0000-0000" }),
      ).rejects.toBeInstanceOf(AppError);
      await expect(
        getUserEmail({ name: "없는사람", phone: "010-0000-0000" }),
      ).rejects.toMatchObject({ category: "NOT_FOUND" });
    });
  });

  describe("getUserById", () => {
    it("id로 유저를 조회한다", async () => {
      const input = buildUserDocumentInput({ email: "found@example.com" });
      const saved = await UserModel.create(input);

      const result = await getUserById(saved._id.toString());

      expect(result.email).toBe("found@example.com");
    });

    it("존재하지 않는 id면 AppError(NOT_FOUND)를 던진다", async () => {
      const missingId = new mongoose.Types.ObjectId().toString();

      await expect(getUserById(missingId)).rejects.toBeInstanceOf(AppError);
      await expect(getUserById(missingId)).rejects.toMatchObject({
        category: "NOT_FOUND",
      });
    });
  });

  describe("changePassword", () => {
    it("비밀번호를 해싱해 갱신하고 true를 리턴한다", async () => {
      const input = buildUserDocumentInput({ password: "old-hashed" });
      await UserModel.create(input);

      const result = await changePassword(input.email, "new-plain-password");

      expect(result).toBe(true);
      const updated = await UserModel.findOne({ email: input.email });
      expect(updated?.password).not.toBe("old-hashed");
      expect(updated?.password).not.toBe("new-plain-password");
    });

    it("존재하지 않는 이메일이면 false를 리턴한다", async () => {
      const result = await changePassword(
        "no-such-user@example.com",
        "new-password",
      );

      expect(result).toBe(false);
    });

    it("탈퇴(deletedAt: 비-null)한 유저는 갱신되지 않는다", async () => {
      const input = buildUserDocumentInput({
        deletedAt: new Date(),
        password: "old-hashed",
      });
      await UserModel.create(input);

      const result = await changePassword(input.email, "new-password");

      expect(result).toBe(false);
      const saved = await UserModel.findOne({ email: input.email }).lean();
      expect(saved?.password).toBe("old-hashed");
    });
  });

  describe("listAdminUsers", () => {
    // createdAt은 timestamps가 자동으로 채우고 immutable로 잠그므로, 순서 검증을
    // 위해 덮어쓰려면 두 보호를 모두 풀어야 한다(order.integration.test.ts와 동일 패턴).
    const setCreatedAt = async (
      userId: mongoose.Types.ObjectId,
      createdAt: Date,
    ) => {
      await UserModel.updateOne(
        { _id: userId },
        { $set: { createdAt } },
        { timestamps: false, overwriteImmutable: true },
      );
    };

    // 세션 주인도 목록에 나타난다. 고정된 과거 가입일을 줘서 정렬 검증에서는
    // 항상 가장 오래된 행이 되게 한다.
    const signIn = async (role: "ADMIN" | "USER") => {
      const user = await UserModel.create(
        buildUserDocumentInput({ name: "세션 관리자", role }),
      );
      await setCreatedAt(user._id, new Date("2020-01-01T00:00:00.000Z"));
      const token = await encrypt({
        id: user._id.toString(),
        role,
        type: "REFRESH",
      });
      vi.mocked(getCookie).mockResolvedValue({ name: "token", value: token });
      return user._id.toString();
    };

    let adminId: string;

    beforeEach(async () => {
      adminId = await signIn("ADMIN");
    });

    it("세션이 없으면 UNAUTHENTICATED를 던진다", async () => {
      vi.mocked(getCookie).mockResolvedValue(undefined);

      await expect(listAdminUsers({})).rejects.toMatchObject({
        category: "UNAUTHENTICATED",
      });
    });

    it("관리자가 아니면 FORBIDDEN을 던진다", async () => {
      await signIn("USER");

      await expect(listAdminUsers({})).rejects.toMatchObject({
        category: "FORBIDDEN",
      });
    });

    it("deletedAt 유무를 status로 계산해 반환한다", async () => {
      await UserModel.create(
        buildUserDocumentInput({ name: "활동 회원", deletedAt: null }),
      );
      await UserModel.create(
        buildUserDocumentInput({
          name: "탈퇴 회원",
          deletedAt: new Date("2026-03-01T00:00:00.000Z"),
        }),
      );

      const result = await listAdminUsers({ q: "회원" });

      expect(
        Object.fromEntries(result.items.map((u) => [u.name, u.status])),
      ).toEqual({ "활동 회원": "active", "탈퇴 회원": "withdrawn" });
    });

    describe("검색(q)", () => {
      it("이름 부분일치로 찾는다", async () => {
        await UserModel.create(buildUserDocumentInput({ name: "김철수" }));
        await UserModel.create(
          buildUserDocumentInput({
            name: "박영희",
            email: "young@example.com",
          }),
        );

        const result = await listAdminUsers({ q: "철수" });

        expect(result.items.map((u) => u.name)).toEqual(["김철수"]);
      });

      it("이메일 부분일치로 찾는다", async () => {
        await UserModel.create(
          buildUserDocumentInput({ email: "chulsoo@example.com" }),
        );
        await UserModel.create(
          buildUserDocumentInput({
            name: "박영희",
            email: "young@example.com",
          }),
        );

        const result = await listAdminUsers({ q: "chulsoo" });

        expect(result.items).toHaveLength(1);
      });

      it("대소문자를 무시한다", async () => {
        await UserModel.create(
          buildUserDocumentInput({ email: "ChulSoo@example.com" }),
        );

        const result = await listAdminUsers({ q: "chulsoo" });

        expect(result.items).toHaveLength(1);
      });

      it("정규식 특수문자를 글자 그대로 찾는다", async () => {
        await UserModel.create(buildUserDocumentInput({ name: "김(철수)" }));
        await UserModel.create(
          buildUserDocumentInput({
            name: "김철수",
            email: "young@example.com",
          }),
        );

        const result = await listAdminUsers({ q: "(철수)" });

        expect(result.items.map((u) => u.name)).toEqual(["김(철수)"]);
      });

      it("조건에 맞는 사용자가 없으면 빈 배열을 리턴한다", async () => {
        await UserModel.create(buildUserDocumentInput());

        const result = await listAdminUsers({ q: "없는사용자" });

        expect(result.items).toEqual([]);
      });

      // 검색·role 필터·커서가 각자 $or를 쓰면 서로를 덮어쓴다 — 함께 걸렸을 때
      // 전부 적용되는지가 이 계약의 핵심이다.
      it("검색어와 role 필터를 함께 적용한다", async () => {
        const target = await UserModel.create(
          buildUserDocumentInput({ name: "김철수", role: "ADMIN" }),
        );
        await UserModel.create(
          buildUserDocumentInput({ name: "김철수", role: "USER" }),
        );

        const result = await listAdminUsers({
          q: "철수",
          role: "ADMIN",
        });

        expect(result.items.map((u) => u.id)).toEqual([target._id.toString()]);
      });

      it("검색어와 offset 페이지를 함께 적용한다", async () => {
        for (let i = 0; i < 3; i += 1) {
          await UserModel.create(buildUserDocumentInput({ name: "김철수" }));
        }
        await UserModel.create(
          buildUserDocumentInput({
            name: "박영희",
            email: "young@example.com",
          }),
        );

        const first = await listAdminUsers({
          q: "철수",
          limit: 2,
          page: 1,
        });
        expect(first.items).toHaveLength(2);
        expect(first.total).toBe(3);

        const second = await listAdminUsers({
          q: "철수",
          limit: 2,
          page: 2,
        });

        expect(second.items).toHaveLength(1);
        expect(second.totalPages).toBe(2);
        expect(
          [...first.items, ...second.items].every((u) => u.name === "김철수"),
        ).toBe(true);
      });
    });

    it("createdAt 내림차순으로 정렬한다", async () => {
      const older = await UserModel.create(buildUserDocumentInput());
      const newer = await UserModel.create(buildUserDocumentInput());
      await setCreatedAt(older._id, new Date("2026-01-01T00:00:00.000Z"));
      await setCreatedAt(newer._id, new Date("2026-02-01T00:00:00.000Z"));

      const result = await listAdminUsers({});

      expect(result.items.map((u) => u.id)).toEqual([
        newer._id.toString(),
        older._id.toString(),
        adminId,
      ]);
    });

    it("같은 createdAt이면 _id 내림차순으로 tie-break한다", async () => {
      const sameCreatedAt = new Date("2026-08-01T00:00:00.000Z");
      const created = [];
      for (let i = 0; i < 3; i += 1) {
        const user = await UserModel.create(buildUserDocumentInput());
        await setCreatedAt(user._id, sameCreatedAt);
        created.push(user._id.toString());
      }

      const result = await listAdminUsers({});

      expect(result.items.map((u) => u.id)).toEqual([
        ...[...created].sort().reverse(),
        adminId,
      ]);
    });

    it("offset 페이지가 total과 totalPages를 반환하고 행이 중복/누락되지 않는다", async () => {
      const created = [];
      for (let i = 0; i < 3; i += 1) {
        const user = await UserModel.create(buildUserDocumentInput());
        await setCreatedAt(user._id, new Date(2026, 0, i + 1));
        created.push(user._id.toString());
      }

      const firstPage = await listAdminUsers({
        role: "USER",
        limit: 2,
        page: 1,
      });
      expect(firstPage.items).toHaveLength(2);
      expect(firstPage).toMatchObject({
        total: 3,
        page: 1,
        limit: 2,
        totalPages: 2,
      });

      const secondPage = await listAdminUsers({
        role: "USER",
        limit: 2,
        page: 2,
      });
      expect(secondPage.items).toHaveLength(1);
      expect(secondPage.totalPages).toBe(2);

      const paged = [...firstPage.items, ...secondPage.items].map((u) => u.id);
      expect(new Set(paged).size).toBe(3);
      expect(paged.sort()).toEqual([...created].sort());
    });

    it("role 필터를 DB 쿼리 단계에서 적용한다", async () => {
      const user = await UserModel.create(
        buildUserDocumentInput({ role: "USER" }),
      );
      await UserModel.create(buildUserDocumentInput({ role: "ADMIN" }));

      const result = await listAdminUsers({ role: "USER" });

      expect(result.items.map((u) => u.id)).toEqual([user._id.toString()]);
    });

    it("role 필터와 offset 페이지를 동시에 적용한다", async () => {
      const users = [];
      for (let i = 0; i < 3; i += 1) {
        const user = await UserModel.create(
          buildUserDocumentInput({ role: "USER" }),
        );
        await setCreatedAt(user._id, new Date(2026, 0, i + 1));
        users.push(user);
      }
      await UserModel.create(buildUserDocumentInput({ role: "ADMIN" }));

      const secondPage = await listAdminUsers({
        role: "USER",
        limit: 2,
        page: 2,
      });

      expect(secondPage.items).toMatchObject([{ role: "USER" }]);
    });

    it("활동 사용자와 탈퇴 사용자를 모두 포함한다(deletedAt으로 제외하지 않는다)", async () => {
      const active = await UserModel.create(
        buildUserDocumentInput({ deletedAt: null }),
      );
      const deleted = await UserModel.create(
        buildUserDocumentInput({ deletedAt: new Date() }),
      );

      const result = await listAdminUsers({});

      expect(result.items.map((u) => u.id).sort()).toEqual(
        [adminId, active._id.toString(), deleted._id.toString()].sort(),
      );
    });

    it("status=active면 활동 사용자만, status=withdrawn이면 탈퇴 사용자만 좁힌다", async () => {
      const active = await UserModel.create(
        buildUserDocumentInput({ deletedAt: null }),
      );
      const withdrawn = await UserModel.create(
        buildUserDocumentInput({ deletedAt: new Date() }),
      );

      const activeResult = await listAdminUsers({
        status: "active",
      });
      const withdrawnResult = await listAdminUsers({
        status: "withdrawn",
      });

      expect(activeResult.items.map((u) => u.id)).toEqual([
        active._id.toString(),
        adminId,
      ]);
      expect(withdrawnResult.items.map((u) => u.id)).toEqual([
        withdrawn._id.toString(),
      ]);
    });

    it("role과 status를 동시에 적용한다", async () => {
      const target = await UserModel.create(
        buildUserDocumentInput({ role: "ADMIN", deletedAt: null }),
      );
      await UserModel.create(
        buildUserDocumentInput({ role: "ADMIN", deletedAt: new Date() }),
      );
      await UserModel.create(
        buildUserDocumentInput({ role: "USER", deletedAt: null }),
      );

      const result = await listAdminUsers({
        role: "ADMIN",
        status: "active",
      });

      expect(result.items.map((u) => u.id)).toEqual([
        target._id.toString(),
        adminId,
      ]);
    });

    it("조건에 맞는 사용자가 없으면 빈 offset 페이지를 리턴한다", async () => {
      const result = await listAdminUsers({ q: "없는사용자" });

      expect(result).toEqual({
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });
    });

    it("잘못된 role은 서비스가 방어적으로 VALIDATION을 던진다", async () => {
      await expect(
        listAdminUsers({ role: "SUPERADMIN" as never }),
      ).rejects.toBeInstanceOf(AppError);
    });

    it("범위를 벗어난 page는 빈 페이지와 전체 건수를 반환한다", async () => {
      await UserModel.create(buildUserDocumentInput());
      const result = await listAdminUsers({ page: 2 });
      expect(result.items).toEqual([]);
      expect(result).toMatchObject({ total: 2, page: 2, totalPages: 1 });
    });

    it("잘못된 limit(0)은 VALIDATION을 던진다", async () => {
      await expect(listAdminUsers({ limit: 0 })).rejects.toMatchObject({
        category: "VALIDATION",
      });
    });

    it.each(["createdAt", "name"] as const)(
      "%s를 양방향 정렬한다",
      async (sort) => {
        const first = await UserModel.create(
          buildUserDocumentInput({ name: "가 사용자" }),
        );
        const second = await UserModel.create(
          buildUserDocumentInput({ name: "나 사용자" }),
        );
        if (sort === "createdAt") {
          await setCreatedAt(first._id, new Date("2026-01-01"));
          await setCreatedAt(second._id, new Date("2026-02-01"));
        }
        const asc = await listAdminUsers({
          role: "USER",
          sort,
          direction: "asc",
        });
        const desc = await listAdminUsers({
          role: "USER",
          sort,
          direction: "desc",
        });
        expect(asc.items.map((item) => item.id)).toEqual([
          first._id.toString(),
          second._id.toString(),
        ]);
        expect(desc.items.map((item) => item.id)).toEqual([
          second._id.toString(),
          first._id.toString(),
        ]);
      },
    );

    it("DTO에 password/phone 등 인증 관련 필드가 없다", async () => {
      await UserModel.create(buildUserDocumentInput());

      const result = await listAdminUsers({});

      expect(result.items).toHaveLength(2);
      const [user] = result.items;
      assert.isDefined(user);
      expect(user).not.toHaveProperty("password");
      expect(user).not.toHaveProperty("phone");
      expect(Object.keys(user).sort()).toEqual(
        ["createdAt", "email", "id", "name", "role", "status"].sort(),
      );
    });
  });
});
