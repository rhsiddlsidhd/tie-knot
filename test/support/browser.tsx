import type { PropsWithChildren } from "react";
import { setupServer } from "msw/node";
import { SWRConfig } from "swr";

const server = setupServer();

// 같은 키를 조회하는 다음 테스트가 이전 응답이나 진행 중인 요청을 재사용하지 않게 한다.
const TestSWR = ({ children }: PropsWithChildren) => (
  <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
    {children}
  </SWRConfig>
);

export { server, TestSWR };
