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
