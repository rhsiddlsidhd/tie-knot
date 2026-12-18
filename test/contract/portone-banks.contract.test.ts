import { describe, expect, it } from "vitest";
import { fetchBanks } from "@/server/integrations/portone/fetch-banks";

describe("PortOne 은행 목록 API", () => {
  it("은행 코드와 한국어 이름을 가진 목록을 응답한다", async () => {
    const banks = await fetchBanks();

    expect(banks.length).toBeGreaterThan(0);
    for (const { bank, name } of banks) {
      expect(bank).not.toBe("");
      expect(name.ko).not.toBe("");
    }
  });
});
