import path from "node:path";

const roles = new Set([
  "setup",
  "factories",
  "fake-servers",
  "playwright",
  "contract",
  "e2e",
]);

function kebabCase(name) {
  return name
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replaceAll("_", "-")
    .toLowerCase();
}

const supportFileName = {
  meta: { type: "problem", schema: [] },
  create(context) {
    return {
      Program(node) {
        const [role, file, ...rest] = path
          .relative(path.join(context.cwd, "test/support"), context.filename)
          .split(path.sep);
        const report = (message) => context.report({ node, message });
        if (!roles.has(role) || !file || rest.length) {
          return report("지원 코드는 test/support의 역할 폴더에 직접 두세요.");
        }
        const name = path.parse(file).name;
        if (
          role === "setup" &&
          /^[a-z][a-z0-9-]*-guard\.integration\.test$/.test(name)
        )
          return;
        if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
          return report(
            "지원 파일은 중간 확장자 없이 소문자 kebab-case로 쓰세요.",
          );
        }
        if (
          node.body.some(
            (statement) =>
              statement.type === "ExportAllDeclaration" ||
              (statement.type === "ExportNamedDeclaration" && statement.source),
          )
        ) {
          return report(
            "지원 심볼은 재수출하지 말고 정의 파일에서 가져오세요.",
          );
        }
        // 선언과 export 분리는 전역 규칙이 검사한다.
        const symbols = node.body.flatMap((statement) => {
          if (
            statement.type !== "ExportNamedDeclaration" ||
            statement.exportKind === "type"
          )
            return [];
          return statement.specifiers
            .filter((specifier) => specifier.exportKind !== "type")
            .map((specifier) => specifier.exported.name);
        });
        if (role === "factories") {
          for (const symbol of symbols) {
            const subject = symbol.match(
              /^build([A-Z][a-zA-Z0-9]*?)(?:Document)?Input$/,
            )?.[1];
            if (!subject)
              return report(
                "공용 빌더 이름은 build<Subject>Input 또는 build<Subject>DocumentInput으로 쓰세요.",
              );
            if (symbols.length > 1 && name !== kebabCase(subject)) {
              return report("여러 빌더는 동일한 대상의 주제명으로 묶으세요.");
            }
          }
        }
        if (symbols.length === 1 && name !== kebabCase(symbols[0])) {
          report(
            `단일 공개 심볼의 파일명은 ${kebabCase(symbols[0])}이어야 합니다.`,
          );
        }
      },
    };
  },
};
export { supportFileName };
