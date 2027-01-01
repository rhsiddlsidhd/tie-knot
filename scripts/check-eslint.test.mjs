import assert from "node:assert/strict";
import { test } from "node:test";
import { ESLint } from "eslint";

const atoms = "src/ui/components/atoms";
const templates = "src/ui/components/templates";
const probeFiles = [
  `${atoms}/LintProbe.tsx`,
  `${atoms}/LintProbe.test.tsx`,
  `${atoms}/lint-probe.test.tsx`,
  `${atoms}/lintProbe.tsx`,
  `${templates}/LintProbe.tsx`,
  `${templates}/LintProbe.test.tsx`,
  `${templates}/LintProbe/index.ts`,
  "src/domain/lint-probe.ts",
  "src/domain/schemas/lint-probe.ts",
  "src/lib/lint-probe.ts",
  "src/server/actions/lint-probe.ts",
  "src/server/data/lint-probe.ts",
  "src/server/http/lint-probe.ts",
  "src/client/lint-probe.ts",
  "src/client/integrations/lint-probe.ts",
  "src/ui/components/molecules/LintProbe.tsx",
  "test/e2e/fixtures.ts",
  "test/contract/example.contract.test.ts",
  "test/support/db.ts",
  "test/support/misc/data.ts",
  "test/support/factories/order.factory.ts",
  "test/support/setup/mongoServer.ts",
  "test/support/factories/product.ts",
  "test/support/setup/db.ts",
  "test/support/factories/feature.ts",
  "test/support/factories/make-order.ts",
  "test/support/factories/build-user-input.ts",
  "test/support/factories/data.ts",
  "test/support/playwright/base.ts",
];

// 가상 파일에만 기본 TypeScript 프로젝트를 사용한다.
const eslint = new ESLint({
  overrideConfig: {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: probeFiles,
          maximumDefaultProjectFileMatchCount_THIS_WILL_SLOW_DOWN_LINTING:
            probeFiles.length,
        },
      },
    },
  },
});

const scriptLint = new ESLint();

async function check(filePath, code, expected = []) {
  const linter = filePath.endsWith(".mjs") ? scriptLint : eslint;
  const [result] = await linter.lintText(code, { filePath });
  assert.deepEqual(
    result.messages.map((message) => message.ruleId),
    expected,
    JSON.stringify(result.messages),
  );
}

test("atom의 PascalCase와 형제 테스트는 허용하고 kebab-case와 camelCase는 거부한다", async () => {
  await check(`${atoms}/LintProbe.tsx`, "");
  await check(`${atoms}/LintProbe.test.tsx`, 'import "./LintProbe";');
  await check(`${atoms}/lint-probe.test.tsx`, 'import "./lint-probe";', [
    "check-file/filename-naming-convention",
  ]);
  await check(`${atoms}/lintProbe.tsx`, "", [
    "check-file/filename-naming-convention",
  ]);
});

test("atom과 template은 같은 계층을 가져올 수 없고 테스트는 자기 대상만 가져온다", async () => {
  for (const dir of [atoms, templates]) {
    const source = `${dir}/LintProbe.tsx`;
    const testFile = `${dir}/LintProbe.test.tsx`;
    await check(testFile, 'import "./LintProbe";');
    const other = "./Other";
    const alias =
      dir === atoms
        ? "@/ui/components/atoms/Other"
        : "@/ui/components/templates/Other";
    await check(source, `import "${other}";`, ["project/no-same-tier-import"]);
    await check(testFile, `import "${alias}";`, [
      "project/no-same-tier-import",
    ]);
  }
  await check(
    `${templates}/LintProbe.test.tsx`,
    'import "@/ui/components/templates/LintProbe";',
  );
  await check(
    `${templates}/LintProbe.tsx`,
    'import "@/ui/components/atoms/Other";',
  );
});

test("template 폴더의 index에서도 같은 계층 재수출을 거부한다", async () => {
  await check(
    `${templates}/LintProbe/index.ts`,
    'export { LintProbe } from "./LintProbe";',
    ["project/no-same-tier-import"],
  );
});

for (const area of ["db", "integrations"]) {
  const file =
    area === "db"
      ? "src/server/db/order.ts"
      : "src/server/integrations/portone/fetch-banks.ts";
  const src = area === "db" ? "../.." : "../../..";

  test(`server/${area}는 다른 영역 중 domain과 lib만 가져온다`, async () => {
    const other =
      area === "db" ? "integrations/portone/fetch-banks" : "db/order";
    for (const path of [
      "@/server/data/auth",
      `${src}/app/layout`,
      "@/client/fetcher",
      `@/server/${other}`,
      `${src}/server/${other}`,
    ]) {
      await check(file, `import "server-only"; import "${path}";`, [
        "import/no-restricted-paths",
      ]);
    }
    await check(
      file,
      `import "server-only"; import "@/domain/product"; import "${src}/lib/cn";`,
    );
  });

  test(`server/${area}에 server-only가 빠지면 거부한다`, async () => {
    await check(file, 'import "@/domain/product";', ["no-restricted-syntax"]);
    await check(file, 'import "server-only";');
  });
}

const restrictedPath = ["import/no-restricted-paths"];
const bankIntegration = "@/server/integrations/portone/fetch-banks";

for (const area of ["data", "http", "actions"]) {
  test(`server/${area}의 허용 영역을 별칭과 상대 경로에 모두 적용한다`, async () => {
    const file = `src/server/${area}/lint-probe.ts`;
    const marker = area === "actions" ? '"use server";' : "";
    const checkPath = (path, allowed) =>
      check(
        file,
        `${marker} import "server-only"; import "${path}";`,
        allowed ? [] : restrictedPath,
      );
    await checkPath("@/domain/product", true);
    await checkPath("../../lib/cn", true);
    await checkPath("../../app/layout", false);
    await checkPath("@/client/fetcher", false);
    await checkPath("../db/order", area === "data");
    await checkPath(bankIntegration, area === "data");
    await checkPath("@/server/data/auth", area !== "http");
    await checkPath("../http/response", area !== "data");
    await checkPath("@/server/actions/create-order-action", false);
    await check(file, marker, ["no-restricted-syntax"]);
  });
}

test("app은 DB와 연동 모듈의 타입도 DAL을 거쳐야 한다", async () => {
  const file = "src/app/api/banks/route.ts";
  await check(file, 'import "../../../server/db/order";', restrictedPath);
  await check(file, `import "${bankIntegration}";`, restrictedPath);
  await check(
    file,
    'import type { UploadSignature } from "@/server/integrations/cloudinary/sign-upload-request"; type Signature = UploadSignature; export type { Signature };',
    restrictedPath,
  );
  await check(
    file,
    'import "@/server/data/auth"; import "@/server/http/response"; import "@/server/actions/create-order-action"; import "@/client/fetcher";',
  );
});

test("app 단위 테스트는 외부 연동 대역을, DB 통합 테스트는 모델을 참조할 수 있다", async () => {
  const unit = "src/app/api/upload/signature/route.test.ts";
  await check(
    unit,
    'import "@/server/integrations/cloudinary/sign-upload-request";',
  );
  await check(unit, 'import "@/server/db/order";', restrictedPath);
  await check(
    "src/app/api/orders/route.integration.test.ts",
    'import "@/server/db/order";',
  );
});

test("client는 같은 영역과 domain, lib, 공개 Action만 가져온다", async () => {
  const file = "src/client/lint-probe.ts";
  for (const path of [
    bankIntegration,
    "../server/db/order",
    "@/server/data/auth",
    "../server/http/response",
    "@/app/layout",
    "../ui/components/ui/button",
    "@test/support/factories/build-order-input",
  ]) {
    await check(
      file,
      `import "client-only"; import "${path}";`,
      restrictedPath,
    );
  }
  await check(
    file,
    'import "client-only"; import "@/domain/product"; import "../lib/cn"; import "@/client/fetcher"; import "@/server/actions/create-order-action"; import "../server/actions/complete-payment-action";',
  );
});

test("client는 공개 Action을 호출할 수 있지만 타입만 가져올 수 없다", async () => {
  for (const [file, prefix] of [
    ["src/client/lint-probe.ts", "@/"],
    ["src/client/integrations/lint-probe.ts", "../../"],
  ]) {
    const path = prefix + "server/actions/create-order-action";
    await check(
      file,
      `"use client"; import type { createOrderAction } from "${path}";
       type CreateOrder = typeof createOrderAction; export type { CreateOrder };`,
      ["no-restricted-syntax"],
    );
    await check(
      file,
      `"use client"; import { createOrderAction } from "${path}";
       createOrderAction(null, new FormData());`,
    );
  }
});

test("client와 브라우저 연동 모듈은 client-only 또는 use client를 명시한다", async () => {
  for (const file of [
    "src/client/lint-probe.ts",
    "src/client/integrations/lint-probe.ts",
  ]) {
    await check(file, 'import "react";', ["no-restricted-syntax"]);
    await check(file, 'import "client-only";');
    await check(file, '"use client";');
    await check(file, '"use client"; import "server-only";', [
      "no-restricted-imports",
    ]);
  }
});

test("Proxy에서 공개 Action을 직접 가져올 수 없다", async () => {
  await check(
    "src/proxy.ts",
    'import "./server/actions/create-order-action";',
    restrictedPath,
  );
});

test("서버 Action의 use server 지시문만으로 server-only를 대신할 수 없다", async () => {
  const file = "src/server/actions/lint-probe.ts";
  await check(file, '"use server";', ["no-restricted-syntax"]);
  await check(file, '"use server"; import "server-only";');
});

test("공개 Action은 파일 첫머리에 use server가 있어야 한다", async () => {
  const file = "src/server/actions/lint-probe.ts";
  await check(file, 'import "server-only";', ["no-restricted-syntax"]);
  await check(file, 'import "server-only"; "use server";', [
    "no-restricted-syntax",
    "@typescript-eslint/no-unused-expressions",
  ]);
  await check(
    "src/server/actions/create-order-action.test.ts",
    'import "server-only";',
  );
});

test("DB 모델 변수는 PascalCase로 쓴다", async () => {
  const file = "src/server/db/order.ts";
  await check(
    file,
    'import "server-only"; const OrderModel = {}; export { OrderModel };',
  );
  await check(
    file,
    'import "server-only"; const orderModel = {}; export { orderModel };',
    ["@typescript-eslint/naming-convention"],
  );
});

for (const file of [
  "src/domain/lint-probe.ts",
  "src/server/data/lint-probe.ts",
]) {
  const area = file.startsWith("src/domain/") ? "domain" : "server/data";
  const marker = area === "domain" ? "" : 'import "server-only"; ';

  test(`${area}에서 Page로 끝나는 type과 interface를 거부한다`, async () => {
    for (const declaration of [
      "type ReviewListPage = string[];",
      "interface ReviewListPage { items: string[] }",
    ]) {
      await check(
        file,
        `${marker}${declaration} export { type ReviewListPage };`,
        ["@typescript-eslint/naming-convention"],
      );
    }
  });

  test(`${area}에서 List로 끝나는 type과 interface를 허용한다`, async () => {
    for (const declaration of [
      "type ReviewList = string[];",
      "interface ReviewList { items: string[] }",
    ]) {
      await check(file, `${marker}${declaration} export { type ReviewList };`);
    }
  });
}

for (const area of ["domain", "lib"]) {
  const file = `src/${area}/lint-probe.ts`;

  test(`${area}에서 별칭과 상대 경로로 다른 프로젝트 영역을 가져올 수 없다`, async () => {
    for (const path of [
      "@/app/layout",
      "../proxy",
      "@/server/db/product",
      "../client/fetcher",
      "@test/support/factories/build-order-input",
    ]) {
      await check(file, `import "${path}";`, ["import/no-restricted-paths"]);
    }
    await check(file, 'import "zod";');
  });

  test(`${area}에서 UI, 서버, DB 패키지와 런타임 표식을 거부한다`, async () => {
    for (const path of [
      "react",
      "react/jsx-runtime",
      "react-dom/client",
      "next",
      "next/server",
      "lucide-react",
      "mongoose",
      "mongodb",
      "server-only",
      "client-only",
      "@portone/server-sdk",
    ]) {
      await check(file, `import "${path}";`, restrictedPath);
    }
    await check(
      file,
      'import type { ReactNode } from "react"; export type { ReactNode };',
      restrictedPath,
    );
    await check(file, 'import "node:fs";', ["import/no-nodejs-modules"]);
  });

  test(`${area}의 동적 import에도 순수 라이브러리 제한을 적용한다`, async () => {
    await check(file, 'import("swr");', restrictedPath);
    await check(file, 'import("react");', restrictedPath);
    await check(file, 'import("date-fns");');
    await check(file, 'import "vitest";', restrictedPath);
    const unit =
      area === "lib" ? "src/lib/date.test.ts" : "src/domain/price.test.ts";
    await check(unit, 'import "vitest";');
    await check(unit, 'import "swr";', restrictedPath);
  });
}

test("domain은 lib를 사용할 수 있고 lib는 domain을 가져올 수 없다", async () => {
  await check("src/domain/lint-probe.ts", 'import "@/lib/cn";');
  await check("src/domain/lint-probe.ts", 'import "./product";');
  await check("src/lib/lint-probe.ts", 'import "./cn";');
  for (const path of ["@/domain/product", "../domain/product"]) {
    await check("src/lib/lint-probe.ts", `import "${path}";`, [
      "import/no-restricted-paths",
    ]);
  }
});

for (const dir of ["domain", "domain/schemas", "lib", "server/db"]) {
  test(`${dir}에서 Schema 변수는 camelCase만 허용하고 타입은 PascalCase로 쓴다`, async () => {
    const file =
      dir === "server/db"
        ? "src/server/db/order.ts"
        : `src/${dir}/lint-probe.ts`;
    const marker = dir === "server/db" ? 'import "server-only";' : "";
    await check(
      file,
      marker +
        "const orderSchema = {}; type Order = typeof orderSchema; export { orderSchema, type Order };",
    );
    await check(
      file,
      marker + "const OrderSchema = {}; export { OrderSchema };",
      ["@typescript-eslint/naming-convention"],
    );
  });
}

test("도메인 공개 함수와 조건 boolean 외의 공개 변수는 UPPER_CASE를 유지한다", async () => {
  const file = "src/domain/lint-probe.ts";
  await check(
    file,
    `
    const calculateTotal = () => 1;
    const getPrice = function () { return 1; };
    const isOpen = true, hasItems = false, canEdit = true, shouldRetry = false;
    const LIMIT = 1;
    export { calculateTotal, getPrice, isOpen, hasItems, canEdit, shouldRetry, LIMIT };
  `,
  );
  for (const value of ["isOpen = 1", "limit = 1", "active = true"]) {
    const name = value.split(" ")[0];
    await check(file, `const ${value}; export { ${name} };`, [
      "@typescript-eslint/naming-convention",
    ]);
  }
});

test("함수 선언도 컴포넌트 이름과 분리 export 규칙을 지킨다", async () => {
  const file = "src/ui/components/molecules/LintProbe.tsx";
  await check(file, "function LintProbe() {} export { LintProbe };");
  await check(file, "function lintProbe() {} export { lintProbe };", [
    "@typescript-eslint/naming-convention",
  ]);
  await check(file, "export function LintProbe() {}", ["no-restricted-syntax"]);
});

test("전역과 Next.js 예외 블록 모두 enum을 차단하고 설정 export 예외를 유지한다", async () => {
  for (const file of [
    "src/domain/lint-probe.ts",
    "src/app/layout.tsx",
    "src/proxy.ts",
  ]) {
    await check(file, "enum Status { Open } export { Status };", [
      "no-restricted-syntax",
    ]);
    await check(file, "export const OTHER = 1;", ["no-restricted-syntax"]);
  }
  await check("src/app/layout.tsx", 'export const runtime = "nodejs";');
  await check("src/proxy.ts", "export const config = {};");
});

test("E2E 초기화를 우회하는 Playwright test 값 import는 fixtures.ts에서만 허용한다", async () => {
  const file = "test/e2e/core.spec.ts";
  const base =
    'import { test as base } from "@playwright/test"; export { base };';
  await check(
    file,
    'import { test } from "@playwright/test"; export { test };',
    ["no-restricted-imports"],
  );
  await check(file, 'import test from "@playwright/test"; export { test };', [
    "no-restricted-imports",
  ]);
  await check(file, base, ["no-restricted-imports"]);
  await check("test/e2e/fixtures.ts", base, ["no-restricted-imports"]);
  await check("test/support/playwright/base.ts", base, [
    "no-restricted-imports",
  ]);
  await check(
    "test/support/playwright/fixtures.ts",
    'import { expect, test as base } from "@playwright/test"; const test = base.extend({}); export { expect, test };',
  );
  await check(
    file,
    'import { test } from "@test/support/playwright/fixtures"; export { test };',
  );
  await check(
    file,
    'import { expect, type Page } from "@playwright/test"; export { expect, type Page };',
  );
  await check(
    file,
    'import type { test } from "@playwright/test"; export type { test };',
  );
});

test("E2E는 초기화 fixture 외의 경로에서 test를 가져올 수 없다", async () => {
  await check(
    "test/e2e/core.spec.ts",
    'import { test as run } from "./fixtures"; export { run };',
    ["no-restricted-imports"],
  );
});

test("지원 파일은 역할 폴더 아래에 두고 중간 확장자와 camelCase를 거부한다", async () => {
  for (const name of [
    "db.ts",
    "misc/data.ts",
    "factories/order.factory.ts",
    "setup/mongoServer.ts",
    "fake-servers/portOne.mjs",
  ]) {
    await check(`test/support/${name}`, "", ["support/file-name"]);
  }
  await check("test/support/setup/network-guard.integration.test.ts", "");
});

test("지원 파일명은 단일 공개 심볼의 모든 단어를 유지한다", async () => {
  const builder =
    "const buildProductInput = () => ({}); export { buildProductInput };";
  await check("test/support/factories/product.ts", builder, [
    "support/file-name",
  ]);
  await check("test/support/factories/build-product-input.ts", builder);
  await check(
    "test/support/setup/db.ts",
    "const clearCollections = () => {}; export { clearCollections };",
    ["support/file-name"],
  );
  await check(
    "test/support/setup/test-swr.tsx",
    "const TestSWR = () => <div/>; export { TestSWR };",
  );
});

test("같은 주제의 여러 빌더는 묶을 수 있고 빌더 이름은 입력 계약을 드러낸다", async () => {
  const code =
    "const buildFeatureInput = () => ({}), buildFeatureDocumentInput = () => ({}); export { buildFeatureInput, buildFeatureDocumentInput };";
  await check("test/support/factories/feature.ts", code);
  await check(
    "test/support/factories/make-order.ts",
    "const makeOrder = () => ({}); export { makeOrder };",
    ["support/file-name"],
  );
});

for (const file of [
  "test/support/factories/build-user-input.ts",
  "test/support/e2e/database.mjs",
  "test/support/fake-servers/port-one.mjs",
  "scripts/e2e/server.mjs",
]) {
  test(`${file}에서 현재 시각과 난수를 금지하고 고정값은 허용한다`, async () => {
    await check(file, "Date.now(); Math.random();", [
      "no-restricted-properties",
      "no-restricted-properties",
    ]);
    await check(file, 'new Date("2026-01-01"); Math.floor(3.5);');
  });
}

test("E2E 밖에서는 Vitest의 test 값을 가져올 수 있다", async () => {
  await check(
    "test/contract/example.contract.test.ts",
    'import { test } from "vitest"; export { test };',
  );
});

test("빌더 여럿을 묶을 때 파일명은 공통 대상과 일치해야 한다", async () => {
  const code =
    "const buildUserInput = () => ({}), buildUserDocumentInput = () => ({}); export { buildUserInput, buildUserDocumentInput };";
  await check("test/support/factories/data.ts", code, ["support/file-name"]);
  await check(
    "test/support/factories/user.ts",
    code.replaceAll("UserDocument", "OrderDocument"),
    ["support/file-name"],
  );
});

test("지원 파일에서 배럴 역할을 하는 재수출을 금지한다", async () => {
  await check(
    "test/support/factories/product.ts",
    'export * from "./build-product-input";',
    ["support/file-name"],
  );
});

test("공개 Server Action에만 Action 접미사를 요구한다", async () => {
  const file = "src/server/actions/lint-probe.ts";
  const header = '"use server"; import "server-only";';
  for (const declaration of [
    "async function save() {}",
    "const save = async () => {};",
  ]) {
    await check(file, header + declaration + "export { save };", [
      "@typescript-eslint/naming-convention",
    ]);
  }
  await check(
    file,
    header +
      "const parse = () => 1; async function saveAction() { return parse(); } export { saveAction };",
  );
  await check(
    "src/server/data/lint-probe.ts",
    'import "server-only"; const save = async () => {}; export { save };',
  );
});

test("허용 영역 밖에서는 NODE_ENV와 공개 값도 직접 읽을 수 없다", async () => {
  for (const file of [
    "src/app/layout.tsx",
    "src/client/fetcher.ts",
    "src/lib/lint-probe.ts",
    "src/proxy.ts",
  ]) {
    await check(
      file,
      (file.startsWith("src/client/") ? 'import "client-only";' : "") +
        'console.log(process.env.NODE_ENV, process["env"].NEXT_PUBLIC_KEY);',
      ["no-restricted-properties", "no-restricted-properties"],
    );
  }
  await check(
    "src/server/actions/lint-probe.ts",
    '"use server"; import "server-only"; console.log(process.env.SECRET);',
    ["no-restricted-properties"],
  );
  await check(
    "src/server/http/lint-probe.ts",
    'import "server-only"; console.log(process.env.SECRET);',
    ["no-restricted-properties"],
  );
  await check("src/client/fetcher.test.ts", "console.log(process.env.SECRET);");
});

test("서버는 비공개 설정을 읽고 브라우저 어댑터는 공개 설정과 빌드 모드만 읽는다", async () => {
  const server = "src/server/data/lint-probe.ts";
  const browser = "src/client/integrations/portone/request-payment.ts";
  await check(server, 'import "server-only"; console.log(process.env.SECRET);');
  await check(
    server,
    'import "server-only"; console.log(process.env.NEXT_PUBLIC_KEY);',
    ["no-restricted-syntax"],
  );
  await check(
    browser,
    'import "client-only"; console.log(process.env.NEXT_PUBLIC_KEY, process.env.NODE_ENV);',
  );
  await check(
    browser,
    'import "client-only"; console.log(process.env.SECRET);',
    ["no-restricted-syntax"],
  );
});

test("공용 UI는 별칭과 상대 경로로 클라이언트 훅을 가져올 수 있다", async () => {
  const file = "src/ui/components/molecules/SearchInputBar.tsx";

  for (const hook of ["useDebounce", "useSearchInput"]) {
    for (const prefix of ["@/", "../../../"]) {
      await check(file, `import "${prefix}client/hooks/${hook}";`);
    }
  }
});

test("공용 UI는 조회와 라우팅 및 도메인 계산을 호출부에 맡긴다", async () => {
  const file = "src/ui/components/molecules/ProductCard.tsx";
  for (const code of [
    'import "swr";',
    'import "swr/infinite";',
    'import { usePathname } from "next/navigation"; export { usePathname };',
    'import { calculatePrice } from "@/domain/price"; calculatePrice();',
    'import { calculatePrice } from "../../../domain/price"; calculatePrice();',
  ]) {
    await check(file, code, ["@typescript-eslint/no-restricted-imports"]);
  }
  await check(file, 'fetch("/api/products");', ["no-restricted-syntax"]);
  await check(
    file,
    'import { ROUTES } from "@/domain/route"; export { ROUTES };',
  );
  await check(
    file,
    'import type { Product } from "@/domain/product"; export type { Product };',
  );
});

test("primitive는 도메인과 cn 이외의 lib 모듈을 참조하지 않는다", async () => {
  const file = "src/ui/components/ui/sheet.tsx";
  await check(file, 'import "@/domain/route";', restrictedPath);
  await check(file, 'import "../../../lib/hangul";', restrictedPath);
  await check(file, 'import "./button"; import "@/lib/cn";');
});

test("공용 UI는 전역 스토어와 런타임 표식을 직접 가져오지 않는다", async () => {
  const file = "src/ui/components/molecules/ProductCard.tsx";
  for (const path of [
    "zustand",
    "zustand/react",
    "client-only",
    "server-only",
  ]) {
    await check(file, `import "${path}";`, [
      "@typescript-eslint/no-restricted-imports",
    ]);
  }
});

test("공용 UI는 Pages Router와 호환 라우터 훅도 호출부에 맡긴다", async () => {
  for (const path of ["next/router", "next/compat/router"]) {
    await check(
      `${atoms}/LintProbe.tsx`,
      `import { useRouter } from "${path}"; export { useRouter };`,
      ["@typescript-eslint/no-restricted-imports"],
    );
  }
});

test("동적 import에도 공용 UI의 조회·라우터·스토어 경계를 적용한다", async () => {
  const file = "src/ui/components/molecules/ProductCard.tsx";
  for (const path of [
    "swr",
    "swr/infinite",
    "zustand",
    "zustand/react",
    "next/navigation",
    "next/router",
    "next/compat/router",
  ]) {
    await check(file, `import("${path}");`, ["no-restricted-syntax"]);
  }
  await check(file, 'import("@/client/hooks/useDebounce");');
  await check(file, 'import("next/image");');
});

test("공용 UI는 도메인 모듈을 통째로 로드해 계산 함수를 가져올 수 없다", async () => {
  for (const path of ["@/domain/price", "../../../domain/price"]) {
    await check(
      "src/ui/components/molecules/ProductCard.tsx",
      `import("${path}").then(({ calculatePrice }) => calculatePrice());`,
      ["no-restricted-syntax"],
    );
  }
});

test("앱과 공용 UI의 구현은 프로젝트 도구 설정을 가져올 수 없다", async () => {
  await check(
    "src/app/layout.tsx",
    'import "../../next.config";',
    restrictedPath,
  );
  await check(
    `${atoms}/LintProbe.tsx`,
    'import "../../../../vitest.config";',
    restrictedPath,
  );
});

test("앱과 공용 UI의 구현은 테스트 지원 모듈을 가져올 수 없다", async () => {
  for (const [file, prefix] of [
    ["src/app/layout.tsx", "../../"],
    [`${atoms}/LintProbe.tsx`, "../../../../"],
  ]) {
    for (const path of ["@test/support", prefix + "test/support"]) {
      await check(
        file,
        `import "${path}/factories/build-order-input";`,
        restrictedPath,
      );
    }
  }
  await check(
    `${atoms}/LintProbe.test.tsx`,
    'import "@test/support/factories/build-order-input";',
  );
});

test("client와 app에서 Action의 테스트 모듈은 공개 Action으로 취급하지 않는다", async () => {
  for (const file of ["src/client/lint-probe.ts", "src/app/layout.tsx"]) {
    const marker = file.startsWith("src/client") ? '"use client";' : "";
    for (const prefix of ["@/", "../"]) {
      const path = prefix + "server/actions/create-order-action";
      await check(file, marker + `import "${path}.test";`, restrictedPath);
      await check(file, marker + `import "${path}";`);
    }
  }
});

test("API 단위 테스트에서 직접 대체하지 않는 외부 연동은 DAL을 거친다", async () => {
  await check(
    "src/app/api/upload/signature/route.test.ts",
    `import "${bankIntegration}";`,
    restrictedPath,
  );
  await check(
    "src/app/api/upload/signature/route.test.ts",
    'import "@/server/integrations/cloudinary/sign-upload-request";',
  );
});

test("일반 객체 타입, 명시적 any, 미사용 인자와 단언을 테스트에서도 검사한다", async () => {
  const file = "src/client/fetcher.test.ts";
  for (const [code, rule] of [
    [
      "type Input = { id: string }; export type { Input };",
      "consistent-type-definitions",
    ],
    ["type Input = any; export type { Input };", "no-explicit-any"],
    [
      "function f(prev: unknown, id: string) { return id; } export { f };",
      "no-unused-vars",
    ],
    [
      "function f(id?: string) { return id!; } export { f };",
      "no-non-null-assertion",
    ],
    [
      "function f(id: string) { return id as string; } export { f };",
      "no-unnecessary-type-assertion",
    ],
    [
      'function f(id: "a" | "b") { switch (id) { case "a": return 1; default: return 2; } } export { f };',
      "switch-exhaustiveness-check",
    ],
  ]) {
    await check(file, code, [`@typescript-eslint/${rule}`]);
  }
});

test("모든 화면에 실리는 루트 파일은 motion을 직접 가져올 수 없다", async () => {
  const importMotion =
    'import { motion } from "motion/react"; export { motion };';
  for (const name of ["layout", "not-found", "global-error"]) {
    const file = `src/app/${name}.tsx`;
    await check(file, importMotion, ["no-restricted-imports"]);
    await check(file, 'import "motion/react-client";', [
      "no-restricted-imports",
    ]);
  }
  for (const file of [
    "src/app/(public)/layout.tsx",
    "src/app/(admin)/admin/not-found.tsx",
    "src/app/_components/KakaoMap.tsx",
  ]) {
    await check(file, importMotion);
  }
});
