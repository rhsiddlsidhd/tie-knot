import "server-only";
import { expect, it, vi } from "vitest";
import { getCookie, setCookie, deleteCookie } from "./cookie";

const store = vi.hoisted(
  () => new Map<string, { name: string; value: string; maxAge?: number }>(),
);
vi.mock("next/headers", () => ({
  cookies: async () => ({
    set(name: string, value: string, options: object) {
      store.set(name, { name, value, ...options });
    },
    get: (name: string) => store.get(name),
    delete: (name: string) => store.delete(name),
  }),
}));

it("로그인 유지를 선택하면 일주일간 유효한 쿠키를 쓰고 삭제 후에는 읽을 수 없다", async () => {
  await setCookie({ name: "token", value: "session", remember: true });
  expect(await getCookie("token")).toMatchObject({
    value: "session",
    maxAge: 604800,
    httpOnly: true,
    sameSite: "strict",
  });
  await deleteCookie("token");
  expect(await getCookie("token")).toBeUndefined();
});

it("만료 시간을 지정하면 로그인 유지 기간보다 우선한다", async () => {
  await setCookie({
    name: "entry",
    value: "token",
    remember: true,
    maxAge: 600,
  });
  expect(await getCookie("entry")).toMatchObject({ maxAge: 600 });
});
