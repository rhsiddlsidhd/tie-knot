// src/와 test/ 안에 배럴(index 모듈)을 두지 않는다.
//
// 배럴 파일이 없으면 `@/server/data` 같은 디렉터리 지정 import는 모듈 해석 단계에서
// 실패하므로 `npm run tsc`가 잡는다. 따라서 이 검사 하나로 두 규칙이 함께 강제된다.
import fs from "node:fs";
import path from "node:path";

const SRC = path.join(process.cwd(), "src");
const walk = (dir, out = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/^index\.[cm]?[jt]sx?$/.test(entry.name)) out.push(full);
  }
  return out;
};

const found = [...walk(SRC), ...walk(path.join(process.cwd(), "test"))].sort();

if (found.length > 0) {
  console.error(
    `배럴 파일 ${found.length}개를 찾았다. src/와 test/ 안에는 index 모듈을 두지 않는다.\n` +
      `심볼이 정의된 파일을 직접 지정해 import한다.`,
  );
  found.forEach((f) => console.error(`  ${path.relative(process.cwd(), f)}`));
  process.exit(1);
}

console.log("배럴 검사 통과");
