import { useMemo, useSyncExternalStore } from "react";

// Next.js는 history.replaceState를 패치해 useSearchParams를 갱신한다. 같은 동작을 재현한다.
// 쓰는 테스트에서 "next/navigation"의 useSearchParams를 이 훅으로 대체한다.
const listeners = new Set<() => void>();
const originalReplaceState = window.history.replaceState.bind(window.history);

window.history.replaceState = (...args) => {
  originalReplaceState(...args);
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const readSearch = () => window.location.search;

const useUrlSearchParams = () => {
  // 동적 렌더링에서는 서버도 요청 주소의 조건을 읽는다. 서버 렌더링에도 지금 주소를 준다.
  const search = useSyncExternalStore(subscribe, readSearch, readSearch);
  return useMemo(() => new URLSearchParams(search), [search]);
};

export { useUrlSearchParams };
