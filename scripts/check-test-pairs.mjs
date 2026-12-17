import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const baselinePath = "scripts/test-pairs-baseline.json";
const screens = new Set([
  "page",
  "layout",
  "loading",
  "error",
  "global-error",
  "not-found",
  "template",
  "default",
]);
const testSuffix = /(?:\.integration)?\.test\.tsx?$/;

function isConstantValue(node) {
  if (ts.isParenthesizedExpression(node) || ts.isSatisfiesExpression(node)) {
    return isConstantValue(node.expression);
  }
  if (ts.isAsExpression(node)) {
    return (
      ts.isTypeReferenceNode(node.type) &&
      node.type.typeName.text === "const" &&
      isConstantValue(node.expression)
    );
  }
  if (ts.isPrefixUnaryExpression(node)) {
    return (
      node.operator === ts.SyntaxKind.MinusToken &&
      (ts.isNumericLiteral(node.operand) || ts.isBigIntLiteral(node.operand))
    );
  }
  if (ts.isTemplateExpression(node)) {
    return node.templateSpans.every((span) => isConstantValue(span.expression));
  }
  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.every(isConstantValue);
  }
  if (ts.isObjectLiteralExpression(node)) {
    return node.properties.every((prop) => {
      if (ts.isShorthandPropertyAssignment(prop))
        return !prop.objectAssignmentInitializer;
      if (ts.isSpreadAssignment(prop)) return isConstantValue(prop.expression);
      return (
        ts.isPropertyAssignment(prop) &&
        (!ts.isComputedPropertyName(prop.name) ||
          isConstantValue(prop.name.expression)) &&
        isConstantValue(prop.initializer)
      );
    });
  }
  if (ts.isSpreadElement(node)) return isConstantValue(node.expression);
  return (
    ts.isIdentifier(node) ||
    ts.isLiteralExpression(node) ||
    node.kind === ts.SyntaxKind.TrueKeyword ||
    node.kind === ts.SyntaxKind.FalseKeyword ||
    node.kind === ts.SyntaxKind.NullKeyword
  );
}

function needsTest(file) {
  const name = path.parse(file).name;
  if (screens.has(name) || file.startsWith("src/ui/components/ui/"))
    return false;
  if (name === "route" || name === "index") return true;

  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
  );
  return source.statements.some((statement) => {
    if (
      ts.isImportDeclaration(statement) ||
      ts.isTypeAliasDeclaration(statement) ||
      ts.isInterfaceDeclaration(statement) ||
      ts.isExportDeclaration(statement)
    )
      return false;
    if (!ts.isVariableStatement(statement)) return true;
    const list = statement.declarationList;
    return (
      !(list.flags & ts.NodeFlags.Const) ||
      list.declarations.some(
        (decl) =>
          !ts.isIdentifier(decl.name) ||
          !decl.initializer ||
          !isConstantValue(decl.initializer),
      )
    );
  });
}

function findViolations() {
  const sources = new Set();
  const tests = [];
  for (const entry of readdirSync("src", {
    recursive: true,
    withFileTypes: true,
  })) {
    if (
      !entry.isFile() ||
      !/\.tsx?$/.test(entry.name) ||
      /(?:\.d\.ts|\.(?:spec|contract\.test|smoke\.test)\.tsx?)$/.test(
        entry.name,
      )
    )
      continue;
    const file = path
      .join(entry.parentPath, entry.name)
      .split(path.sep)
      .join("/");
    if (testSuffix.test(file)) tests.push(file);
    else sources.add(file);
  }

  const paired = new Set();
  const violations = [];
  for (const test of tests) {
    const base = test.replace(testSuffix, "");
    const candidates = [base + ".ts", base + ".tsx"].filter((file) =>
      sources.has(file),
    );
    if (candidates.length > 1) {
      throw new Error(`${test}의 대상이 중복됩니다. ${candidates.join(", ")}`);
    }
    if (candidates.length === 0) violations.push(test);
    else paired.add(candidates[0]);
  }
  for (const file of sources) {
    if (!paired.has(file) && needsTest(file)) violations.push(file);
  }
  return violations.sort();
}

function describe(file) {
  if (testSuffix.test(file)) {
    const base = path.basename(file.replace(testSuffix, ""));
    return `고아 테스트 ${file} → ${base}.ts 또는 ${base}.tsx 필요`;
  }
  const base = path.parse(file).name;
  return `짝 없는 소스 ${file} → ${base}.test.ts(x) 또는 ${base}.integration.test.ts(x) 필요`;
}

function check() {
  const current = findViolations();
  const update = process.argv.includes("--update-baseline");
  const baseline =
    update && !existsSync(baselinePath)
      ? current
      : JSON.parse(readFileSync(baselinePath, "utf8"));
  const previous = new Set(baseline);
  const remaining = new Set(current);
  const added = current.filter((file) => !previous.has(file));
  const resolved = baseline.filter((file) => !remaining.has(file));
  const orphans = current.filter((file) => testSuffix.test(file)).length;
  console.log(
    `짝 없는 소스 ${current.length - orphans}건, 고아 테스트 ${orphans}건. baseline은 예외 목록이 아니며 이전 부채만 기록하고 줄여 갑니다.`,
  );
  for (const file of added) console.error("신규", describe(file));
  if (!update || added.length) {
    for (const file of resolved) console.error("해소", file);
    if (resolved.length)
      console.error(
        "신규 위반을 해결한 뒤 npm run check:test-pairs -- --update-baseline 으로 해소 항목을 삭제하세요.",
      );
    if (added.length || resolved.length) process.exitCode = 1;
    return;
  }
  writeFileSync(baselinePath, JSON.stringify(current, null, 2) + "\n");
  console.log(`${baselinePath} 갱신 완료`);
}

try {
  check();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
