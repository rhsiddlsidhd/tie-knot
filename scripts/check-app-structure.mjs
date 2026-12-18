import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const privateFolders = new Set([
  "_components",
  "_hooks",
  "_utils",
  "_constants",
  "_types",
]);

function rendersToaster(file) {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
  );
  const names = new Set(["Toaster"]);
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const bindings = statement.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    for (const specifier of bindings.elements) {
      if (specifier.propertyName?.text === "Toaster") {
        names.add(specifier.name.text);
      }
    }
  }

  function visit(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName;
      if (ts.isIdentifier(tag) && names.has(tag.text)) return true;
      if (ts.isPropertyAccessExpression(tag) && tag.name.text === "Toaster")
        return true;
    }
    return ts.forEachChild(node, visit);
  }
  return visit(source);
}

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
    /^layout\.[jt]sx?$/.test(entry.name) &&
    file !== "src/app/layout.tsx" &&
    rendersToaster(file)
  ) {
    problems.push(`${file} — Toaster는 src/app/layout.tsx에서만 렌더링합니다.`);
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
    "앱 구조 정상 — private 폴더 이름과 route.ts, Toaster 위치를 확인했습니다.",
  );
}
