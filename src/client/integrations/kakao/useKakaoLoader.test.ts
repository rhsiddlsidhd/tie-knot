import { renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useKakaoLoader } from "./useKakaoLoader";

vi.mock("react-kakao-maps-sdk", () => ({ useKakaoLoader: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
});

it("지도 키가 비어 있으면 설정 오류를 알린다", () => {
  vi.stubEnv("NEXT_PUBLIC_KAKAO_MAP_API_KEY", "");
  expect(() => renderHook(useKakaoLoader)).toThrow(
    "카카오맵 API 키가 없습니다.",
  );
});
