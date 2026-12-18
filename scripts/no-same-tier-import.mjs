import path from "node:path";

const src = path.resolve(import.meta.dirname, "../src");
const components = path.join(src, "ui/components");

// zone만으로는 테스트마다 다른 형제 파일 하나를 예외로 지정할 수 없다.
const noSameTierImport = {
  meta: { type: "problem", schema: [] },
  create(context) {
    const file = context.filename;
    const dir = path.dirname(file);
    const [tier] = path.relative(components, file).split(path.sep);
    const tierRoot = path.join(components, tier) + path.sep;
    const testTarget = file.replace(/(?:\.integration)?\.test\.tsx?$/, "");

    function check(node) {
      const source = node.source?.value;
      if (typeof source !== "string") return;
      if (!source.startsWith(".") && !source.startsWith("@/")) return;

      const target = source.startsWith("@/")
        ? path.join(src, source.slice(2))
        : path.join(dir, source);
      if (!target.startsWith(tierRoot)) return;
      if (file !== testTarget && target.replace(/\.tsx?$/, "") === testTarget)
        return;
      // 배럴 제거 PR까지의 전환기 예외. 재수출 문법은 check-no-barrels에서 검사한다.
      if (
        node.type === "ExportNamedDeclaration" &&
        /^index\.tsx?$/.test(path.basename(file)) &&
        source === "./" + path.basename(dir)
      )
        return;

      context.report({
        node: node.source,
        message: `${tier}는 같은 계층을 import할 수 없습니다. 테스트는 자기 대상만 참조하세요.`,
      });
    }
    return {
      ImportDeclaration: check,
      ImportExpression: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
    };
  },
};

export { noSameTierImport };
