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

function modulePath(node) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node))
    return node.moduleSpecifier;
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
    return node.argument.literal;
  if (ts.isExternalModuleReference(node)) return node.expression;
  if (!ts.isCallExpression(node)) return;
  const callee = node.expression;
  if (
    callee.kind === ts.SyntaxKind.ImportKeyword ||
    (ts.isIdentifier(callee) && callee.text === "require") ||
    (ts.isPropertyAccessExpression(callee) &&
      ts.isIdentifier(callee.expression) &&
      callee.expression.text === "vi" &&
      [
        "mock",
        "doMock",
        "unmock",
        "doUnmock",
        "importActual",
        "importMock",
      ].includes(callee.name.text))
  )
    return node.arguments[0];
}

function checkImport(file, name) {
  if (!name.startsWith(".") && !name.startsWith("@/")) return;

  const target = name.startsWith("@/")
    ? path.posix.join("src", name.slice(2))
    : path.posix.join(path.posix.dirname(file), name);
  if (target !== "src/app" && !target.startsWith("src/app/")) return;

  if (name.startsWith("@/")) {
    problems.push(`${file} — @/app 대신 상대 경로를 사용하세요: ${name}`);
  }

  const parts = target.split("/");
  const index = parts.findIndex((part) => privateFolders.has(part));
  if (index === -1) return;
  const owner = parts.slice(0, index).join("/");
  if (!file.startsWith(owner + "/")) {
    problems.push(
      `${file} — 자기 세그먼트와 조상의 private만 참조할 수 있습니다: ${name}`,
    );
  }
}

function checkImports(file, source) {
  function visit(node) {
    const specifier = modulePath(node);
    if (specifier && ts.isStringLiteralLike(specifier)) {
      checkImport(file, specifier.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

function rendersToaster(source) {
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
  if (!entry.isFile()) continue;
  if (/Template(?:\.|$)/.test(entry.name)) {
    problems.push(`${file} — 라우트 전용 Template 파일을 만들 수 없습니다.`);
  }
  if (!/\.[cm]?[jt]sx?$/.test(entry.name)) continue;
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
  );
  checkImports(file, source);
  if (
    /^layout\.[jt]sx?$/.test(entry.name) &&
    file !== "src/app/layout.tsx" &&
    rendersToaster(source)
  ) {
    problems.push(`${file} — Toaster는 src/app/layout.tsx에서만 렌더링합니다.`);
  }
  if (entry.name === "route.ts" && !file.startsWith("src/app/api/")) {
    problems.push(`${file} — route.ts는 src/app/api/ 아래에만 둡니다.`);
  }
}

if (problems.length) {
  for (const problem of problems.sort()) console.error(problem);
  process.exitCode = 1;
} else {
  console.log(
    "앱 구조 정상 — 상대 경로, private 이름·소유, Template, route.ts와 Toaster 위치를 확인했습니다.",
  );
}
