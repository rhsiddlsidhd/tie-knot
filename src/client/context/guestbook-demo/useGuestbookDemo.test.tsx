import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { GuestbookDemoProvider } from "./GuestbookDemoProvider";
import { useGuestbookDemo } from "./useGuestbookDemo";

it("빈 데모 방명록에 글을 추가하면 첫 글을 읽을 수 있다", () => {
  const { result } = renderHook(useGuestbookDemo, {
    wrapper: ({ children }) => (
      <GuestbookDemoProvider initialValue={{ entries: [] }}>
        {children}
      </GuestbookDemoProvider>
    ),
  });
  act(() =>
    result.current[1]({
      type: "ADD_ENTRY",
      payload: { author: "친구", message: "축하해", password: "1234" },
    }),
  );
  expect(result.current[0].entries).toMatchObject([
    { id: "demo-1", message: "축하해" },
  ]);
});
