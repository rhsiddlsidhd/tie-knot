import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const tiers = ["ui", "atoms", "molecules", "organisms", "templates"];

function checkTier(tier, files, folders) {
  const dir = `src/ui/components/${tier}`;
  const problems = folders.map(
    (folder) => `${dir}/${folder}/ — ${tier}는 하위 폴더를 두지 않는다`,
  );
  if (tier === "ui") return problems;

  const components = new Set(
    files.filter((file) => /^[A-Z][A-Za-z0-9]*\.tsx$/.test(file)),
  );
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
    console.log("컴포넌트 티어 구조 정상");
  }
}

export { checkTier };
