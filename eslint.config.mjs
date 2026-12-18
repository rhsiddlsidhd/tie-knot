import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import checkFile from "eslint-plugin-check-file";
import { noSameTierImport } from "./scripts/no-same-tier-import.mjs";
import { supportFileName } from "./scripts/support-file-name.mjs";

const NO_ENUM = {
  selector: "TSEnumDeclaration",
  message: "enum 대신 리터럴 유니온이나 as const 배열·객체를 사용하세요.",
};

const TYPE_NAMING_CONVENTIONS = [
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
      "no-restricted-syntax": [
        "error",
        NO_ENUM,
        {
          selector: "ExportNamedDeclaration[declaration!=null]",
          message:
            "선언과 export를 분리하라 — 파일 끝에 export { X } 형태로 모아라.",
        },
      ],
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
      "@typescript-eslint/naming-convention": [
        "error",
        ...TYPE_NAMING_CONVENTIONS,
      ],
      "import/no-default-export": "error",
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            {
              target: "./src/core",
              from: "./src/models",
              message: "core는 순수해야 한다",
            },
            {
              target: "./src/core",
              from: "./src/services",
              message: "core는 순수해야 한다",
            },
            {
              target: "./src/core",
              from: "./src/db",
              message: "core는 순수해야 한다",
            },
            {
              target: "./src/core",
              from: "./src/adapters",
              message: "core는 순수해야 한다",
            },
            {
              target: "./src/core",
              from: "./src/actions",
              message: "core는 순수해야 한다",
            },
            {
              target: "./src/core",
              from: "./src/server",
              message: "core는 순수해야 한다",
            },
            {
              target: "./src/core",
              from: "./src/ui",
              message: "core는 순수해야 한다",
            },
            {
              target: "./src/core",
              from: "./src/app",
              message: "core는 순수해야 한다",
            },
            {
              target: "./src/models",
              from: "./src/ui",
              message: "모델은 UI를 모른다",
            },
            {
              target: "./src/services",
              from: "./src/ui",
              message: "서비스는 UI를 모른다",
            },
            {
              target: "./src/db",
              from: "./src/ui",
              message: "DB는 UI를 모른다",
            },
            {
              target: "./src/server",
              from: "./src/ui",
              message: "서버는 UI를 모른다",
            },
            {
              target: "./src/ui",
              from: "./src/models",
              message: "UI는 model을 직접 못 만진다",
            },
            {
              target: "./src/ui",
              from: "./src/services",
              message: "UI는 service를 직접 못 만진다",
            },
            {
              target: "./src/ui",
              from: "./src/db",
              message: "UI는 DB를 직접 못 만진다",
            },
            {
              target: "./src/actions",
              from: "./src/models",
              message: "action은 model을 직접 못 만진다",
            },
            {
              target: "./src/actions",
              from: "./src/db",
              message: "action은 DB를 직접 못 만진다",
            },
            {
              target: "./src/actions",
              from: "./src/adapters",
              message: "action은 adapter를 직접 못 만진다",
            },
            {
              target: "./src/services",
              from: "./src/actions",
              message: "서비스는 action을 모른다",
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
    files: ["src/core/domain/**/*.{ts,tsx}"],
    ignores: ["src/core/domain/**/*.test.ts", "src/core/domain/**/*.test.tsx"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...TYPE_NAMING_CONVENTIONS,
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
      "src/actions/**/*.{ts,tsx}",
      "src/services/**/*.{ts,tsx}",
      "src/core/utils/**/*.{ts,tsx}",
      "src/adapters/server/**/*.{ts,tsx}",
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
        ...TYPE_NAMING_CONVENTIONS,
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
        ...TYPE_NAMING_CONVENTIONS,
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
        ...TYPE_NAMING_CONVENTIONS,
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
        ...TYPE_NAMING_CONVENTIONS,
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
        ...TYPE_NAMING_CONVENTIONS,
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
        ...TYPE_NAMING_CONVENTIONS,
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
    files: ["src/core/schemas/**/*.{ts,tsx}", "src/models/**/*.{ts,tsx}"],
    ignores: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        ...TYPE_NAMING_CONVENTIONS,
        {
          selector: "variable",
          filter: { regex: "[Ss]chema$", match: true },
          format: ["PascalCase", "camelCase"],
        },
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
    files: ["src/core/**/*.{ts,tsx}"],
    ignores: ["src/core/**/*.test.ts", "src/core/**/*.test.tsx"],
    rules: {
      "import/no-nodejs-modules": "error",
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "mongoose", message: "core는 Mongoose에 의존하지 않는다" },
            { name: "next", message: "core는 Next.js에 의존하지 않는다" },
            {
              name: "server-only",
              message: "core는 runtime marker에 의존하지 않는다",
            },
            {
              name: "client-only",
              message: "core는 runtime marker에 의존하지 않는다",
            },
          ],
          patterns: [
            {
              group: ["mongoose/*"],
              message: "core는 Mongoose에 의존하지 않는다",
            },
            { group: ["next/*"], message: "core는 Next.js에 의존하지 않는다" },
          ],
        },
      ],
    },
  },
  {
    files: ["src/actions/**/*.{ts,tsx}"],
    ignores: ["src/actions/**/*.test.ts", "src/actions/**/*.test.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "client-only",
              message: "action은 client-only marker를 사용하지 않는다",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/actions/**/*.test.{ts,tsx}"],
    rules: {
      "import/no-restricted-paths": "off",
    },
  },
  {
    // 공용 컴포넌트는 데이터 조회·Server Action·라우터 훅·전역 스토어에 묶이지 않는다.
    // 값은 props, 동작은 callback으로 받고, 이런 결합은 라우트(page.tsx·_components)나 layout이 맡는다.
    files: [
      "src/ui/components/{atoms,molecules,organisms,templates}/**/*.{ts,tsx}",
    ],
    ignores: [
      "src/ui/components/**/*.test.ts",
      "src/ui/components/**/*.test.tsx",
    ],
    rules: {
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
              group: [
                "swr/*",
                "@/actions/*",
                "@/services/*",
                "@/ui/stores",
                "@/ui/stores/*",
              ],
              allowTypeImports: true,
              message:
                "공용 컴포넌트는 데이터 조회·Server Action·서비스·전역 스토어에 묶이지 않는다",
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
    // 전환기에는 atom의 두 표기법을 허용하고 기존 컴포넌트 폴더와 파일명 대응은 유지한다.
    files: ["src/ui/components/**/*.{ts,tsx}"],
    plugins: {
      "check-file": checkFile,
    },
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        {
          "src/ui/components/ui/*.{ts,tsx}": "KEBAB_CASE",
          "src/ui/components/atoms/[A-Z]*.{ts,tsx}": "PASCAL_CASE",
          "src/ui/components/atoms/!([A-Z]*).{ts,tsx}": "KEBAB_CASE",
          "src/ui/components/{molecules,organisms,templates}/*/!(index).{ts,tsx}":
            "<1>",
        },
        {
          ignoreMiddleExtensions: true,
        },
      ],
      "check-file/folder-naming-convention": [
        "error",
        {
          "src/ui/components/molecules/*/": "PASCAL_CASE",
          "src/ui/components/organisms/*/": "PASCAL_CASE",
          "src/ui/components/templates/*/": "PASCAL_CASE",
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
