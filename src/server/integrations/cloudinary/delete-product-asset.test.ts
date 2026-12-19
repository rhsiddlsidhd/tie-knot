import "server-only";
import { describe, expect, it, vi } from "vitest";

const { destroy, config } = vi.hoisted(() => ({
  destroy: vi.fn(),
  config: vi.fn(),
}));
vi.mock("cloudinary", () => ({ v2: { config, uploader: { destroy } } }));

import { deleteProductAsset } from "./delete-product-asset";

describe("deleteProductAsset", () => {
  it("업로드 asset을 invalidate 옵션으로 삭제한다", async () => {
    destroy.mockResolvedValue({ result: "ok" });

    await deleteProductAsset("products/images/a");

    expect(destroy).toHaveBeenCalledWith("products/images/a", {
      resource_type: "image",
      invalidate: true,
    });
  });

  it("Cloudinary 삭제 실패를 EXTERNAL_SERVICE로 전파한다", async () => {
    destroy.mockResolvedValue({ result: "failed" });

    await expect(deleteProductAsset("products/images/a")).rejects.toMatchObject(
      {
        category: "EXTERNAL_SERVICE",
      },
    );
  });
});

it("환경 변수가 없으면 Cloudinary 기본 설정을 undefined로 덮지 않는다", async () => {
  vi.resetModules();
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", undefined);
  vi.stubEnv("CLOUDINARY_API_KEY", undefined);
  vi.stubEnv("CLOUDINARY_API_SECRET", undefined);
  try {
    await import("./delete-product-asset");
    expect(config.mock.calls.at(-1)?.[0]).toStrictEqual({});
  } finally {
    vi.unstubAllEnvs();
  }
});
