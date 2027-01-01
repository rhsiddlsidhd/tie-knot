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

// domain과 server의 타입에서 Page는 화면 이름과 섞이므로 목록은 List로 쓴다.
const DOMAIN_SERVER_NAMING_CONVENTIONS = [
  ...NAMING_CONVENTIONS,
  {
    selector: ["typeAlias", "interface"],
    filter: { regex: "Page$", match: true },
    format: ["PascalCase"],
    custom: { regex: "Page$", match: false },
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

const CLIENT_SYNTAX = [
  ...RESTRICTED_SYNTAX,
  {
    selector:
      "Program:not([body.0.directive='use client']):not(:has(ImportDeclaration[source.value='client-only'][importKind!='type'][specifiers.length=0]))",
    message:
      '클라이언트 모듈에 import "client-only"; 또는 "use client";를 명시하세요.',
  },
  {
    selector:
      "ImportDeclaration[source.value=/^(@\\u002F|(\\.\\.\\u002F)+)server\\u002Factions\\u002F/]:matches([importKind='type'], :has(ImportSpecifier[importKind='type']))",
    message: "공개 Action은 호출용으로만 가져오고 공유 타입은 domain에 두세요.",
  },
];

const ENV_ACCESS =
  "MemberExpression[object.name='process']:matches([property.name='env'], [property.value='env'])";
const PUBLIC_ENV =
  ":matches([property.name=/^NEXT_PUBLIC_/], [property.value=/^NEXT_PUBLIC_/])";

// 경로 검사로 정적·동적 import 모두에서 검토한 순수 패키지만 허용한다.
const PURE_PACKAGES = [
  "node_modules/clsx",
  "node_modules/date-fns",
  "node_modules/date-fns-tz",
  "node_modules/tailwind-merge",
  "node_modules/zod",
];

function pureZones(isTest = false) {
  return ["domain", "lib"].map((area) => ({
    target: "./src/" + area,
    from: ".",
    except: [
      "src/lib",
      ...(area === "domain" ? ["src/domain"] : []),
      ...PURE_PACKAGES,
      ...(isTest ? ["node_modules/vitest"] : []),
    ],
    message: area + "에서는 순수 라이브러리와 lib만 참조하세요.",
  }));
}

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

// 앱과 UI 구현에서 테스트 지원 코드나 프로젝트 도구를 가져오지 않는다.
const APP_UI_IMPORTS = {
  target: [
    "./src/app/**/!(*.test).{ts,tsx}",
    "./src/ui/components/**/!(*.test).{ts,tsx}",
  ],
  from: ".",
  except: ["src", "node_modules"],
  message: "앱과 공용 UI 구현은 src와 외부 패키지만 참조하세요.",
};

const ACTION_TESTS = {
  target: ["./src/app", "./src/client"],
  from: "./src/server/actions/**/*.test.{ts,tsx}",
  message: "공개 Action 구현만 가져오세요.",
};

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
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
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-definitions": ["error", "interface"],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "all",
          argsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/no-unnecessary-type-assertion": "error",
      "@typescript-eslint/switch-exhaustiveness-check": [
        "error",
        { considerDefaultExhaustiveForUnions: false },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/consistent-type-exports": "error",
      "@typescript-eslint/naming-convention": ["error", ...NAMING_CONVENTIONS],
      "import/no-default-export": "error",
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            ...pureZones(),
            ...moduleZones(),
            APP_UI_IMPORTS,
            ACTION_TESTS,
            {
              target: ["./src/proxy.ts", "./src/server/actions"],
              from: "./src/server/actions",
              message: "공개 Action은 client와 app에서만 호출하세요.",
            },
            {
              target: "./src/app",
              from: ["./src/server/db", "./src/server/integrations"],
              message: "app은 server/data를 통해 DB와 외부 서비스를 사용한다",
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
      "src/client/integrations/**/*",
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
    files: ["src/client/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    ignores: ["src/**/*.{test,spec,config}.*"],
    rules: {
      "no-restricted-syntax": CLIENT_SYNTAX,
      "no-restricted-imports": ["error", "server-only"],
    },
  },
  {
    files: ["src/client/integrations/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    ignores: ["src/**/*.{test,spec,config}.*"],
    rules: {
      "no-restricted-syntax": [
        ...CLIENT_SYNTAX,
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
      "import/no-restricted-paths": [
        "error",
        { zones: [...moduleZones(true), ACTION_TESTS] },
      ],
    },
  },
  // 두 Route 단위 테스트에서 직접 대체하는 SDK 어댑터만 허용한다.
  ...[
    [
      "src/app/api/upload/signature/route.test.ts",
      "cloudinary/sign-upload-request.ts",
    ],
    [
      "src/app/api/subway/\\[station\\]/route.test.ts",
      "seoul-open-api/fetch-seoul-open-api.ts",
    ],
  ].map(([file, adapter]) => ({
    files: [file],
    rules: {
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            ACTION_TESTS,
            { target: "./src/app", from: "./src/server/db" },
            {
              target: "./src/app",
              from: "./src/server/integrations",
              except: [adapter],
            },
          ],
        },
      ],
    },
  })),
  {
    // 실제 DB를 사용하는 통합 테스트에만 연결과 시드 모델을 허용한다.
    files: [
      "src/app/api/**/route.integration.test.ts",
      "src/app/**/page.integration.test.ts",
    ],
    rules: {
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            ACTION_TESTS,
            { target: "./src/app", from: "./src/server/integrations" },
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
        ...DOMAIN_SERVER_NAMING_CONVENTIONS,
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
    files: ["src/server/{actions,data,http,integrations}/**/*.{ts,tsx}"],
    ignores: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...DOMAIN_SERVER_NAMING_CONVENTIONS,
        CAMEL_CASE_FUNCTION,
      ],
    },
  },
  {
    files: [
      "src/lib/**/*.{ts,tsx}",
      "src/client/integrations/{clipboard,deeplink,geolocation,next,portone}/**/*.{ts,tsx}",
      "src/client/fetcher.ts",
      "src/client/stores/create-app-store.ts",
      "src/client/stores/slices/**/*.{ts,tsx}",
      "src/client/context/**/reducer.ts",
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
      "src/client/hooks/**/*.{ts,tsx}",
      "src/client/{stores,context,integrations}/**/use*.{ts,tsx}",
      "src/app/**/_hooks/**/*.{ts,tsx}",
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
      "src/client/integrations/cloudinary/CloudinaryWidget.tsx",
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
    files: [
      "src/client/stores/StoreProvider.tsx",
      "src/client/context/**/*Provider.tsx",
    ],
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
    files: ["src/client/context/create-state-context.tsx"],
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
    files: ["src/domain/schemas/**/*.{ts,tsx}", "src/server/db/**/*.{ts,tsx}"],
    ignores: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...DOMAIN_SERVER_NAMING_CONVENTIONS,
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
    },
  },
  {
    files: ["src/{domain,lib}/**/*.test.{ts,tsx}"],
    rules: {
      "import/no-restricted-paths": ["error", { zones: pureZones(true) }],
    },
  },
  {
    files: ["src/server/actions/**/*.{ts,tsx}"],
    ignores: ["src/server/actions/**/*.test.{ts,tsx}"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...DOMAIN_SERVER_NAMING_CONVENTIONS,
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
          selector:
            "ImportExpression[source.value=/^(@\\u002F|(\\.\\.\\u002F)+)domain\\u002F/]",
          message: "도메인 타입과 상수는 정적 import로 명시하세요.",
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
    // shadcn CLI가 생성한 객체 타입은 원본을 유지한다.
    files: ["src/ui/components/ui/carousel.tsx"],
    rules: { "@typescript-eslint/consistent-type-definitions": "off" },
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
    // 루트 파일의 클라이언트 코드는 모든 화면에 실리므로 애니메이션은 CSS로만 만든다.
    files: ["src/app/{layout,not-found,global-error}.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^motion(/|$)",
              message:
                "루트 파일의 코드는 모든 화면에 실린다. 애니메이션은 CSS로 만드세요.",
            },
          ],
        },
      ],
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
