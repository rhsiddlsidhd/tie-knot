import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { GuestbookDemoProvider } from "./GuestbookDemoProvider";
import { useGuestbookDemo } from "./useGuestbookDemo";

it("초기값을 생략하면 데모 방명록 24개를 제공한다", () => {
  const { result } = renderHook(useGuestbookDemo, {
    wrapper: ({ children }) => (
      <GuestbookDemoProvider>{children}</GuestbookDemoProvider>
    ),
  });
  expect(result.current[0].entries).toHaveLength(24);
});
