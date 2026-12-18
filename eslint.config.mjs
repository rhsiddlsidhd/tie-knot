import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import checkFile from "eslint-plugin-check-file";
import { noSameTierImport } from "./scripts/no-same-tier-import.mjs";
import { supportFileName } from "./scripts/support-file-name.mjs";

const NO_ENUM = {
  selector: "TSEnumDeclaration",
  message: "enum 대신 리터럴 유니온이나 as const 배열·객체를 사용하세요.",
};

const RESTRICTED_SYNTAX = [
  "error",
  NO_ENUM,
  {
    selector: "ExportNamedDeclaration[declaration!=null]",
    message: "선언과 export를 분리하라 — 파일 끝에 export { X } 형태로 모아라.",
  },
];

const NAMING_CONVENTIONS = [
  {
    selector: "variable",
    filter: { regex: "[Ss]chema$", match: true },
    format: ["camelCase"],
    custom: { regex: "Schema$", match: true },
  },

  {
    selector: ["typeAlias", "interface", "class", "enum", "enumMember"],
    format: ["PascalCase"],
    custom: { regex: "[A-Z]{2,}", match: false },
  },
  {
    selector: "typeParameter",
    format: ["PascalCase"],
  },
];

const CAMEL_CASE_FUNCTION = {
  selector: ["variable", "function"],
  types: ["function"],
  format: ["camelCase"],
};

const PASCAL_CASE_EXPORTED_FUNCTION = {
  selector: ["variable", "function"],
  modifiers: ["exported"],
  types: ["function"],
  format: ["PascalCase"],
};

const HOOK_FUNCTION = {
  selector: ["variable", "function"],
  modifiers: ["exported"],
  types: ["function"],
  format: ["camelCase"],
  custom: { regex: "^use[A-Z]", match: true },
};

const PLAYWRIGHT_IMPORTS = [
  {
    name: "@playwright/test",
    importNames: ["test", "default"],
    allowTypeImports: true,
    message: "test는 @test/support/playwright/fixtures에서 가져오세요.",
  },
];

const SERVER_ONLY = {
  selector:
    "Program:not(:has(ImportDeclaration[source.value='server-only'][importKind!='type'][specifiers.length=0]))",
  message: '서버 모듈 상단에 import "server-only";를 추가하세요.',
};

const ENV_ACCESS =
  "MemberExpression[object.name='process']:matches([property.name='env'], [property.value='env'])";
const PUBLIC_ENV =
  ":matches([property.name=/^NEXT_PUBLIC_/], [property.value=/^NEXT_PUBLIC_/])";

const MODULE_DEPENDENCIES = {
  "server/db": [],
  "server/integrations": [],
  "server/http": [],
  "server/data": ["server/db", "server/integrations"],
  "server/actions": ["server/data", "server/http"],
  client: ["server/actions"],
};

function moduleZones(isTest = false) {
  return Object.entries(MODULE_DEPENDENCIES).map(([area, dependencies]) => ({
    target: `./src/${area}`,
    from: ".",
    except: [
      `src/${area}`,
      ...dependencies.map((dependency) => `src/${dependency}`),
      "src/domain",
      "src/lib",
      "node_modules",
      ...(isTest ? ["test/support"] : []),
    ],
    message: `${area}에서 허용되지 않은 의존 경로다`,
  }));
}

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "separate-type-imports" },
      ],
      "no-restricted-syntax": RESTRICTED_SYNTAX,
    },
  },
  {
    files: ["test/support/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    plugins: { support: { rules: { "file-name": supportFileName } } },
    rules: {
      "support/file-name": "error",
      "import/no-default-export": "error",
    },
  },
  {
    files: ["{test/support,scripts/e2e}/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    rules: {
      "no-restricted-properties": [
        "error",
        { object: "Date", property: "now", message: "고정 시각을 사용하세요." },
        {
          object: "Math",
          property: "random",
          message: "고정값이나 테스트별 순번을 사용하세요.",
        },
      ],
    },
  },
  {
    files: ["test/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    ignores: ["test/support/playwright/fixtures.ts"],
    rules: {
      "no-restricted-imports": ["error", { paths: PLAYWRIGHT_IMPORTS }],
    },
  },
  {
    files: ["test/e2e/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: PLAYWRIGHT_IMPORTS,
          patterns: [
            {
              regex:
                "^(?!@test/support/playwright/fixtures$|@playwright/test$)",
              importNames: ["test"],
              allowTypeImports: true,
              message: "자동 초기화 fixture에서 test를 가져오세요.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-exports": "error",
      "@typescript-eslint/naming-convention": ["error", ...NAMING_CONVENTIONS],
      "import/no-default-export": "error",
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            {
              target: "./src/domain",
              from: ".",
              except: ["src/domain", "src/lib", "node_modules"],
              message: "domain은 다른 프로젝트 영역 중 lib만 참조할 수 있다",
            },
            {
              target: "./src/lib",
              from: ".",
              except: ["src/lib", "node_modules"],
              message: "lib는 다른 프로젝트 영역에 의존할 수 없다",
            },
            ...moduleZones(),
            {
              target: "./src/ui",
              from: "./src/server",
              message: "공용 UI는 서버 모듈을 가져올 수 없다",
            },
            {
              target: "./src/app",
              from: ["./src/server/db", "./src/server/integrations"],
              message: "app은 server/data를 통해 DB와 외부 서비스를 사용한다",
            },
            {
              target: "./src/ui/components",
              from: "./src",
              // server는 위의 src/ui 전체 규칙으로 차단한다.
              except: ["ui/components", "domain", "lib", "server"],
              message:
                "공용 UI에는 값과 콜백을 전달하고 앱과 브라우저 로직은 호출부에서 조립하세요.",
            },
            {
              target: "./src/ui/components/ui",
              from: "./src/domain",
              message: "primitive는 도메인을 참조하지 않는다",
            },
            {
              target: "./src/ui/components/ui",
              from: "./src/lib",
              except: ["cn.ts"],
              message: "primitive는 lib에서 cn만 사용한다",
            },
            // Atomic 계층은 아래 방향으로만 의존한다. ui는 shadcn 원본이라 어떤 계층도 모른다.
            {
              target: "./src/ui/components/ui",
              from: "./src/ui/components/atoms",
              message:
                "컴포넌트는 아래 계층만 조합한다(molecule·organism은 같은 계층 조합 허용)",
            },
            {
              target: "./src/ui/components/ui",
              from: "./src/ui/components/molecules",
              message:
                "컴포넌트는 아래 계층만 조합한다(molecule·organism은 같은 계층 조합 허용)",
            },
            {
              target: "./src/ui/components/ui",
              from: "./src/ui/components/organisms",
              message:
                "컴포넌트는 아래 계층만 조합한다(molecule·organism은 같은 계층 조합 허용)",
            },
            {
              target: "./src/ui/components/ui",
              from: "./src/ui/components/templates",
              message:
                "컴포넌트는 아래 계층만 조합한다(molecule·organism은 같은 계층 조합 허용)",
            },
            {
              target: "./src/ui/components/atoms",
              from: "./src/ui/components/molecules",
              message:
                "컴포넌트는 아래 계층만 조합한다(molecule·organism은 같은 계층 조합 허용)",
            },
            {
              target: "./src/ui/components/atoms",
              from: "./src/ui/components/organisms",
              message:
                "컴포넌트는 아래 계층만 조합한다(molecule·organism은 같은 계층 조합 허용)",
            },
            {
              target: "./src/ui/components/atoms",
              from: "./src/ui/components/templates",
              message:
                "컴포넌트는 아래 계층만 조합한다(molecule·organism은 같은 계층 조합 허용)",
            },
            {
              target: "./src/ui/components/molecules",
              from: "./src/ui/components/organisms",
              message:
                "컴포넌트는 아래 계층만 조합한다(molecule·organism은 같은 계층 조합 허용)",
            },
            {
              target: "./src/ui/components/molecules",
              from: "./src/ui/components/templates",
              message:
                "컴포넌트는 아래 계층만 조합한다(molecule·organism은 같은 계층 조합 허용)",
            },
            {
              target: "./src/ui/components/organisms",
              from: "./src/ui/components/templates",
              message:
                "컴포넌트는 아래 계층만 조합한다(molecule·organism은 같은 계층 조합 허용)",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/server/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    rules: {
      "no-restricted-syntax": [...RESTRICTED_SYNTAX, SERVER_ONLY],
    },
  },
  {
    files: ["src/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    ignores: [
      "src/**/*.{test,spec,config}.*",
      "src/server/{data,integrations,db}/**/*",
      "src/adapters/browser/**/*",
    ],
    rules: {
      "no-restricted-properties": [
        "error",
        {
          object: "process",
          property: "env",
          message: "서버 설정 또는 브라우저 어댑터를 통해 읽으세요.",
        },
      ],
    },
  },
  {
    files: [
      "src/server/{data,integrations,db}/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}",
    ],
    ignores: ["src/**/*.{test,spec,config}.*"],
    rules: {
      "no-restricted-syntax": [
        ...RESTRICTED_SYNTAX,
        SERVER_ONLY,
        {
          selector: `MemberExpression${PUBLIC_ENV} > ${ENV_ACCESS}.object`,
          message: "NEXT_PUBLIC_*는 브라우저 어댑터에서만 읽으세요.",
        },
      ],
    },
  },
  {
    files: ["src/adapters/browser/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    ignores: ["src/**/*.{test,spec,config}.*"],
    rules: {
      "no-restricted-syntax": [
        ...RESTRICTED_SYNTAX,
        {
          selector: `${ENV_ACCESS}:not(MemberExpression:matches(${PUBLIC_ENV}, [property.name='NODE_ENV'], [property.value='NODE_ENV']) > .object)`,
          message: "브라우저에서는 NEXT_PUBLIC_*와 NODE_ENV만 읽으세요.",
        },
      ],
    },
  },
  {
    files: ["src/{server,client}/**/*.test.{ts,tsx}"],
    rules: {
      "import/no-restricted-paths": ["error", { zones: moduleZones(true) }],
    },
  },
  {
    // DB 통합 테스트의 모델·시드와 API 단위 테스트의 외부 연동 대역만 허용한다.
    files: ["src/app/api/**/route.test.ts"],
    rules: {
      "import/no-restricted-paths": [
        "error",
        { zones: [{ target: "./src/app", from: "./src/server/db" }] },
      ],
    },
  },
  {
    files: [
      "src/app/api/**/*.integration.test.ts",
      "src/app/**/page.integration.test.ts",
    ],
    rules: {
      "import/no-restricted-paths": [
        "error",
        { zones: [{ target: "./src/app", from: "./src/server/integrations" }] },
      ],
    },
  },
  {
    // client 이관 전까지 기존 훅과 스토어의 Action 참조만 유지한다.
    files: [
      "src/ui/hooks/useMobileInvitationForm{,.test}.ts",
      "src/ui/hooks/usePortOnePayment{,.test}.ts",
      "src/ui/stores/slices/order.slice.ts",
    ],
    rules: {
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            { target: "./src/ui", from: "./src/server", except: ["actions"] },
          ],
        },
      ],
    },
  },
  {
    files: ["src/domain/**/*.{ts,tsx}"],
    ignores: ["src/domain/**/*.test.ts", "src/domain/**/*.test.tsx"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...NAMING_CONVENTIONS,
        {
          selector: ["variable", "function"],
          modifiers: ["exported"],
          types: ["function"],
          format: ["camelCase", "UPPER_CASE"],
        },
        {
          selector: "variable",
          modifiers: ["exported"],
          types: ["boolean"],
          filter: { regex: "^(is|has|can|should)[A-Z]", match: true },
          format: ["camelCase"],
        },
        {
          selector: "variable",
          modifiers: ["exported"],
          format: ["UPPER_CASE"],
        },
      ],
    },
  },
  {
    files: [
      "src/server/{actions,data,http,integrations}/**/*.{ts,tsx}",
      "src/lib/**/*.{ts,tsx}",
      "src/adapters/browser/{clipboard,deeplink,geolocation,portone}/**/*.{ts,tsx}",
      "src/ui/stores/app.store.ts",
      "src/ui/stores/slices/**/*.{ts,tsx}",
      "src/ui/context/createStateContext.tsx",
      "src/ui/context/**/reducer.ts",
      "src/app/**/_utils/**/*.{ts,tsx}",
    ],
    ignores: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...NAMING_CONVENTIONS,
        CAMEL_CASE_FUNCTION,
      ],
    },
  },
  {
    files: [
      "src/ui/hooks/**/*.{ts,tsx}",
      "src/app/**/_hooks/**/*.{ts,tsx}",
      "src/ui/stores/use-app-store.ts",
      "src/adapters/browser/**/use*.{ts,tsx}",
    ],
    ignores: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...NAMING_CONVENTIONS,
        HOOK_FUNCTION,
        CAMEL_CASE_FUNCTION,
      ],
    },
  },
  {
    files: [
      "src/ui/components/{molecules,organisms,templates}/**/*.{ts,tsx}",
      "src/app/**/_components/**/*.{ts,tsx}",
      "src/adapters/browser/cloudinary/widget.tsx",
    ],
    ignores: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...NAMING_CONVENTIONS,
        PASCAL_CASE_EXPORTED_FUNCTION,
        {
          selector: ["variable", "function"],
          types: ["function"],
          format: ["camelCase", "PascalCase"],
        },
      ],
    },
  },
  {
    files: ["src/ui/stores/provider.tsx"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...NAMING_CONVENTIONS,
        {
          selector: "variable",
          modifiers: ["exported"],
          format: ["PascalCase"],
        },
      ],
    },
  },
  {
    files: ["src/ui/context/createStateContext.tsx"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...NAMING_CONVENTIONS,
        {
          selector: ["variable", "function"],
          types: ["function"],
          format: ["camelCase", "PascalCase"],
        },
      ],
    },
  },
  {
    files: ["src/ui/context/**/provider.tsx"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...NAMING_CONVENTIONS,
        {
          selector: ["variable", "function"],
          modifiers: ["exported"],
          types: ["function"],
          format: ["camelCase", "PascalCase"],
        },
      ],
    },
  },
  {
    files: ["src/domain/schemas/**/*.{ts,tsx}", "src/server/db/**/*.{ts,tsx}"],
    ignores: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...NAMING_CONVENTIONS,
        {
          selector: "variable",
          filter: { regex: "[Mm]odel$", match: true },
          format: ["PascalCase"],
        },
        CAMEL_CASE_FUNCTION,
      ],
    },
  },
  {
    files: ["src/{domain,lib}/**/*.{ts,tsx}"],
    rules: {
      "import/no-nodejs-modules": "error",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex:
                "^(react|react-dom|next|lucide|lucide-react|mongoose|mongodb|server-only|client-only|@portone/server-sdk|cloudinary|nodemailer)(/|$)",
              message:
                "domain과 lib는 UI, 서버 SDK, DB 드라이버, 런타임 표식에 의존하지 않는다",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/server/actions/**/*.{ts,tsx}"],
    ignores: ["src/server/actions/**/*.test.{ts,tsx}"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...NAMING_CONVENTIONS,
        {
          ...CAMEL_CASE_FUNCTION,
          modifiers: ["exported"],
          custom: { regex: "Action$", match: true },
        },
        CAMEL_CASE_FUNCTION,
      ],
      "no-restricted-syntax": [
        ...RESTRICTED_SYNTAX,
        SERVER_ONLY,
        {
          selector: "Program:not([body.0.directive='use server'])",
          message: '공개 Action 파일은 "use server"로 시작하세요.',
        },
      ],
      "no-restricted-imports": ["error", "client-only"],
    },
  },
  {
    // 공용 컴포넌트는 데이터 조회·Server Action·라우터 훅·전역 스토어에 묶이지 않는다.
    // 값은 props, 동작은 callback으로 받고, 이런 결합은 라우트(page.tsx·_components)나 layout이 맡는다.
    files: ["src/ui/components/**/*.{ts,tsx}"],
    ignores: [
      "src/ui/components/**/*.test.ts",
      "src/ui/components/**/*.test.tsx",
    ],
    rules: {
      "no-restricted-syntax": [
        ...RESTRICTED_SYNTAX,
        {
          selector:
            "CallExpression:matches([callee.name='fetch'], [callee.property.name='fetch'])",
          message: "공용 UI의 데이터 조회는 호출부에서 처리하세요.",
        },
        {
          // no-restricted-imports는 동적 import를 검사하지 않는다. esquery에서 /는 정규식의 끝이다.
          selector:
            "ImportExpression:matches([source.value=/^(swr|zustand)(\\u002F|$)/], [source.value='next/navigation'], [source.value='next/router'], [source.value='next/compat/router'])",
          message: "조회·라우터·전역 스토어는 호출부에서 연결하세요.",
        },
      ],
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "next/navigation",
              importNames: [
                "useRouter",
                "usePathname",
                "useSearchParams",
                "useParams",
                "useSelectedLayoutSegment",
                "useSelectedLayoutSegments",
              ],
              message:
                "공용 컴포넌트는 라우터 훅을 쓰지 않는다 — 경로·이동은 props와 callback으로 받는다",
            },
            {
              name: "swr",
              message:
                "공용 컴포넌트는 데이터를 조회하지 않는다 — 값은 props로 받는다",
            },
          ],
          patterns: [
            {
              group: ["next/router", "next/compat/router"],
              allowTypeImports: true,
              message: "라우팅은 호출부에서 처리하세요.",
            },
            {
              group: [
                "swr/**",
                "zustand",
                "zustand/**",
                "client-only",
                "server-only",
              ],
              message:
                "공용 UI는 데이터 조회, 전역 스토어와 런타임 표식을 가져오지 않는다.",
            },
            {
              regex: "^(@/|(\\.\\./)+)(ui/)?(services|client)(/|$)",
              message:
                "공용 컴포넌트는 데이터 조회·Server Action·서비스·전역 스토어에 묶이지 않는다",
            },
            {
              regex: "^(@/|(\\.\\./)+)domain/",
              caseSensitive: true,
              allowTypeImports: true,
              allowImportNamePattern: "^[A-Z][A-Z0-9_]*$",
              message:
                "도메인 타입과 상수만 가져오고 표시 값은 호출부에서 계산하세요.",
            },
          ],
        },
      ],
      // 같은 계층 조합을 허용하는 대신 순환은 막는다.
      "import/no-cycle": "error",
    },
  },
  {
    files: ["src/ui/components/{atoms,templates}/**/*.{ts,tsx}"],
    plugins: {
      project: { rules: { "no-same-tier-import": noSameTierImport } },
    },
    rules: { "project/no-same-tier-import": "error" },
  },
  {
    files: ["src/ui/components/**/*.{ts,tsx}"],
    plugins: {
      "check-file": checkFile,
    },
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        {
          "src/ui/components/ui/*.{ts,tsx}": "KEBAB_CASE",
          "src/ui/components/{atoms,molecules,organisms,templates}/*.{ts,tsx}":
            "PASCAL_CASE",
        },
        {
          ignoreMiddleExtensions: true,
        },
      ],
    },
  },
  {
    // Next.js 파일 컨벤션이 요구하는 export default만 허용한다 — src/app/AGENTS.md
    files: [
      "src/app/**/page.tsx",
      "src/app/**/layout.tsx",
      "src/app/**/loading.tsx",
      "src/app/**/error.tsx",
      "src/app/global-error.tsx",
      "src/app/**/not-found.tsx",
      "src/app/global-not-found.tsx",
      "src/app/**/template.tsx",
      "src/app/**/default.tsx",
      "src/app/**/forbidden.tsx",
      "src/app/**/unauthorized.tsx",
      "src/app/**/icon*.tsx",
      "src/app/**/apple-icon*.tsx",
      "src/app/**/opengraph-image.tsx",
      "src/app/**/twitter-image.tsx",
      "src/app/**/manifest.ts",
      "src/app/**/robots.ts",
      "src/app/**/sitemap.ts",
    ],
    rules: {
      "import/no-default-export": "off",
    },
  },
  {
    // Next.js는 route segment config를 직접 export한 const 선언에서 정적으로 추출한다.
    files: [
      "src/app/**/page.tsx",
      "src/app/**/layout.tsx",
      "src/app/**/route.ts",
      "src/app/**/icon*.tsx",
      "src/app/**/apple-icon*.tsx",
      "src/app/**/opengraph-image.tsx",
      "src/app/**/twitter-image.tsx",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        NO_ENUM,
        {
          selector:
            "ExportNamedDeclaration[declaration!=null]:not(:has(VariableDeclarator[id.name=/^(dynamic|dynamicParams|fetchCache|maxDuration|preferredRegion|revalidate|runtime|unstable_instant)$/]))",
          message:
            "선언과 export를 분리하라 — Next.js가 정적으로 분석하는 route segment config만 inline export가 허용된다.",
        },
      ],
    },
  },
  {
    // Proxy matcher config도 직접 export한 const 선언이어야 build-time 정적 분석이 가능하다.
    files: ["src/proxy.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        NO_ENUM,
        {
          selector:
            "ExportNamedDeclaration[declaration!=null]:not(:has(VariableDeclarator[id.name='config']))",
          message:
            "선언과 export를 분리하라 — Next.js가 정적으로 분석하는 proxy config만 inline export가 허용된다.",
        },
      ],
    },
  },
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "scripts/*",
      "!scripts/e2e/",
      ".claude/hooks/**",
      ".claude/worktrees/**",
      "coverage/**",
    ],
  },
];

export default eslintConfig;
