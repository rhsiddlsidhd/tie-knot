import { readdirSync } from "node:fs";
import path from "node:path";

const privateFolders = new Set([
  "_components",
  "_hooks",
  "_utils",
  "_constants",
  "_types",
]);

const problems = [];
for (const entry of readdirSync("src/app", {
  recursive: true,
  withFileTypes: true,
})) {
  const file = path
    .join(entry.parentPath, entry.name)
    .split(path.sep)
    .join("/");
  if (
    entry.isDirectory() &&
    entry.name.startsWith("_") &&
    !privateFolders.has(entry.name)
  ) {
    problems.push(
      `${file} — 허용된 private 폴더는 ${[...privateFolders].join(", ")}입니다.`,
    );
  }
  if (
    entry.isFile() &&
    entry.name === "route.ts" &&
    !file.startsWith("src/app/api/")
  ) {
    problems.push(`${file} — route.ts는 src/app/api/ 아래에만 둡니다.`);
  }
}

if (problems.length) {
  for (const problem of problems.sort()) console.error(problem);
  process.exitCode = 1;
} else {
  console.log(
    "앱 구조 정상 — private 폴더 이름과 route.ts 위치를 확인했습니다.",
  );
}
