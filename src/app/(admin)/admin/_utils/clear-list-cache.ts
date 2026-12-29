import { mutate } from "swr";

// 등록·수정한 뒤 목록으로 돌아가기 전에 부른다. SWR은 같은 요청을 2초 안에 다시 보내지 않아,
// 비우지 않으면 저장하기 전 목록이 그대로 남을 수 있다. 비우면 서버가 새로 조회한 목록을 보여준다.
const clearListCache = (endpoint: string) => {
  void mutate(
    (key) => typeof key === "string" && key.startsWith(`${endpoint}?`),
    undefined,
  );
};

export { clearListCache };
