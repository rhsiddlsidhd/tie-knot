import { describe, expect, it } from "vitest";

const BASE_URL = process.env.SMOKE_BASE_URL || "https://tie-knot.vercel.app";

const request = (path: string) =>
  fetch(new URL(path, BASE_URL), { redirect: "manual" });

describe("배포된 운영 앱", () => {
  it.each([
    { path: "/", content: "웨딩 이커머스 Tie Knot" },
    { path: "/login", content: "로그인" },
    { path: "/products/accessory", content: "웨딩소품" },
  ])("$path 화면이 열리고 제목을 보여준다", async ({ path, content }) => {
    const response = await request(path);

    expect(response.status).toBe(200);
    const headings = (await response.text()).match(/<h1[^>]*>[^<]*/g) ?? [];
    expect(headings.join("\n")).toContain(content);
  });

  it("상품 조회 API가 DB의 상품을 응답한다", async () => {
    const response = await request("/api/products");

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.items.length).toBeGreaterThan(0);
  });

  it.each(["/my-orders", "/admin"])(
    "로그인하지 않고 %s에 들어가면 로그인 화면으로 이동한다",
    async (path) => {
      const response = await request(path);

      expect(response.status).toBe(307);
      const location = response.headers.get("location") ?? "";
      expect(new URL(location, BASE_URL).pathname).toBe("/login");
    },
  );
});
