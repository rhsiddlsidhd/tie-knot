import http from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";

import { takeBlockedHosts } from "../../support/setup/network-guard";

describe("외부 네트워크 차단", () => {
  it.each(["http://example.invalid", "https://example.invalid"])(
    "%s로 보내는 fetch를 차단하고 기록한다",
    async (url) => {
      await expect(fetch(url)).rejects.toMatchObject({
        cause: {
          message:
            "테스트에서 외부 네트워크 요청을 차단했습니다: example.invalid",
        },
      });

      expect(takeBlockedHosts()).toEqual(["example.invalid"]);
    },
  );

  it("http 모듈로 보내는 요청을 차단하고 기록한다", async () => {
    const error = await new Promise<Error>((resolve) => {
      http.get("http://example.invalid").on("error", resolve);
    });

    expect(error.message).toContain("example.invalid");
    expect(takeBlockedHosts()).toEqual(["example.invalid"]);
  });

  it("로컬 서버 연결은 허용한다", async () => {
    const server = http.createServer((_request, response) => {
      response.end("ok");
    });
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );

    try {
      const { port } = server.address() as AddressInfo;
      const response = await fetch(`http://127.0.0.1:${port}`);

      expect(await response.text()).toBe("ok");
      expect(takeBlockedHosts()).toEqual([]);
    } finally {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
