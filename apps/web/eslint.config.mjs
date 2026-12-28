import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Pages read changing content through "@/content", never straight from the sample files.
  {
    files: ["src/**"],
    ignores: ["src/content/**"],
    rules: { "no-restricted-imports": ["error", { patterns: ["**/content/sample", "**/content/sample/*", "**/content/live"] }] },
  },
  // Words a reader sees live in src/i18n/dictionaries (fixed) or src/content (changing), so
  // switching the language switches all of them. See "Where text lives" in docs/ARCHITECTURE.md.
  {
    files: ["src/app/**/*.tsx", "src/components/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...[
          "JSXText[value=/[A-Za-z가-힣]{2,}/]",
          "JSXElement > JSXExpressionContainer > Literal[value=/[A-Za-z가-힣]{2,}/]",
          "JSXElement > JSXExpressionContainer > ConditionalExpression > Literal[value=/[A-Za-z가-힣]{2,}/]",
          "JSXAttribute[name.name=/^(aria-label|alt|title|placeholder|label)$/] > Literal[value=/[A-Za-z가-힣]{2,}/]",
        ].map((selector) => ({ selector, message: "Put this text in src/i18n/dictionaries (en and ko) and read it from there." })),
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
