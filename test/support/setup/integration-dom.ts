import { afterAll, afterEach, beforeAll } from "vitest";
import { mswServer } from "../fake-servers/msw-server";

const nativeFetch = globalThis.fetch;
const unhandled: string[] = [];

beforeAll(() => {
  mswServer.listen({
    onUnhandledRequest(request, print) {
      unhandled.push(request.method + " " + request.url);
      print.error();
    },
  });
  const interceptedFetch = globalThis.fetch;
  globalThis.fetch = (input, init) =>
    interceptedFetch(
      typeof input === "string" && input.startsWith("/")
        ? new URL(input, "http://localhost")
        : input,
      init,
    );
});

afterEach(() => {
  mswServer.resetHandlers();
  // SWR이 요청 오류를 처리해도 누락된 핸들러를 놓치지 않는다.
  if (unhandled.length) {
    throw new Error("MSW 미처리 요청 " + unhandled.splice(0).join(", "));
  }
});

afterAll(() => {
  mswServer.close();
  globalThis.fetch = nativeFetch;
});
