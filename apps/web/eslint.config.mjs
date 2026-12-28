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
  // No words inside components: fixed text lives in src/i18n/dictionaries (every language must
  // have the same keys), changing text in the content map. Then a language switch and the
  // pipeline each have one place to go.
  {
    files: ["src/**/*.tsx"],
    rules: {
      "react/jsx-no-literals": ["error", { noStrings: false, allowedStrings: [" ", ".", "“", "”", "★", "·", "/", "%", ":", ": ", "+", "▲", "▼", "–", "—", "→", "×"] }],
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name=/^(aria-label|title|placeholder|alt|label)$/] > Literal[value=/\\p{L}/u]",
          message: "Put this text in src/i18n/dictionaries (en.ts and ko.ts).",
        },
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
