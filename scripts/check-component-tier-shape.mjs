import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const flatTiers = ["ui", "atoms"];
const tiers = [...flatTiers, "molecules", "organisms", "templates"];

function checkTier(tier, files, folders) {
  const dir = `src/ui/components/${tier}`;
  if (flatTiers.includes(tier)) {
    return folders.map(
      (folder) => `${dir}/${folder}/ — ${tier}는 하위 폴더를 두지 않는다`,
    );
  }

  // 전환기에는 기존 폴더의 이름과 컴포넌트 파일명 대응을 ESLint가 계속 검사한다.
  const components = new Set(
    files.filter((file) => /^[A-Z][A-Za-z0-9]*\.tsx$/.test(file)),
  );
  const problems = [];
  for (const file of files) {
    if (components.has(file)) continue;
    const test = /^(.+?)(?:\.integration)?\.test\.tsx?$/.exec(file);
    if (test && components.has(test[1] + ".tsx")) continue;
    problems.push(
      `${dir}/${file} — 직속 파일은 PascalCase.tsx 컴포넌트와 그 형제 테스트만 허용합니다.`,
    );
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = tiers.flatMap((tier) => {
    const entries = fs.readdirSync(path.join("src/ui/components", tier), {
      withFileTypes: true,
    });
    return checkTier(
      tier,
      entries.filter((entry) => entry.isFile()).map((entry) => entry.name),
      entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
    );
  });

  if (problems.length) {
    console.error(`컴포넌트 티어 구조 위반 ${problems.length}건`);
    for (const problem of problems) console.error(problem);
    process.exitCode = 1;
  } else {
    console.log(
      "컴포넌트 티어 구조 정상 — 전환기에는 molecules/organisms/templates의 기존 폴더와 직속 배치를 모두 허용합니다.",
    );
  }
}

export { checkTier };
