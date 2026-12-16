import { Socket } from "node:net";

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const blockedHosts: string[] = [];

// net.Socket#connect는 (options), (port, host), (path)와 net.connect가 넘기는
// 정규화된 배열([options, callback])을 모두 받는다. IPC path면 undefined를 돌려준다.
const getTargetHost = (args: unknown[]): string | undefined => {
  const target = Array.isArray(args[0]) ? args[0][0] : args[0];

  if (typeof target === "object" && target !== null) {
    const { host, path } = target as { host?: string; path?: string };
    return path ? undefined : (host ?? "localhost");
  }
  if (typeof target === "string" && Number.isNaN(Number(target))) {
    return undefined;
  }
  return typeof args[1] === "string" ? args[1] : "localhost";
};

// fetch, http(s), nodemailer, MongoDB driver가 모두 거치는 소켓 연결에서 막는다.
// MSW가 처리한 요청은 소켓을 열지 않으므로 영향을 받지 않는다.
const blockExternalNetwork = () => {
  const connect = Socket.prototype.connect as (...args: unknown[]) => Socket;

  Socket.prototype.connect = function (this: Socket, ...args: unknown[]) {
    const host = getTargetHost(args);
    if (host === undefined || LOOPBACK_HOSTS.has(host)) {
      return connect.apply(this, args);
    }

    blockedHosts.push(host);
    const error = new Error(
      `테스트에서 외부 네트워크 요청을 차단했습니다: ${host}`,
    );
    // 바로 destroy하면 TLS 클라이언트가 listener를 붙이기 전에 오류가 난다.
    // 실제 DNS 실패와 같은 경로로 실패시키고 패킷은 보내지 않는다.
    return connect.call(this, {
      host: "blocked.invalid",
      port: 1,
      lookup: (
        _hostname: string,
        _options: unknown,
        callback: (error: Error) => void,
      ) => callback(error),
    });
  } as typeof Socket.prototype.connect;
};

const takeBlockedHosts = () => blockedHosts.splice(0);

export { blockExternalNetwork, takeBlockedHosts };
