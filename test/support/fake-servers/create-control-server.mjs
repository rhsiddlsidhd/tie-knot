import http from "node:http";

// 앱 프로세스 밖에서 테스트마다 DB와 결제 상태를 초기화한다.
function createControlServer(resetState) {
  return http.createServer(async (request, response) => {
    if (request.method !== "POST" || request.url !== "/reset") {
      response.writeHead(404).end();
      return;
    }

    try {
      await resetState();
      response.writeHead(204).end();
    } catch (error) {
      console.error("E2E 상태 초기화 실패", error);
      response.writeHead(500).end(String(error));
    }
  });
}

export { createControlServer };
