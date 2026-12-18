import { afterEach } from "vitest";

import {
  blockExternalNetwork,
  takeBlockedHosts,
} from "../../infra/network-guard";

blockExternalNetwork();

// 제품 코드가 연결 오류를 잡아 처리하면 테스트가 통과해 버리므로 여기서 다시 실패시킨다.
afterEach(() => {
  const hosts = takeBlockedHosts();
  if (hosts.length > 0) {
    throw new Error(
      `처리되지 않은 외부 네트워크 요청: ${[...new Set(hosts)].join(", ")}. MSW 또는 adapter 경계에서 대체하세요.`,
    );
  }
});
