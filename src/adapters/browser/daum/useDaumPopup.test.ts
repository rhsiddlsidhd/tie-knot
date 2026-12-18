import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useDaumPopup } from "./useDaumPopup";

vi.mock("react-daum-postcode", () => ({
  useDaumPostcodePopup:
    () =>
    ({ onComplete }: { onComplete: (address: object) => void }) => {
      onComplete({
        address: "서울시 강남구 테헤란로 123",
        addressType: "R",
        bname: "역삼동",
        buildingName: "예식장",
      });
    },
}));

it("도로명 주소를 고르면 동과 건물명을 덧붙인 주소를 반환한다", () => {
  const { result } = renderHook(useDaumPopup);
  expect(result.current.address).toBe("");
  act(() => result.current.handleDaumAddressPopup());
  expect(result.current.address).toBe(
    "서울시 강남구 테헤란로 123 (역삼동, 예식장)",
  );
});
