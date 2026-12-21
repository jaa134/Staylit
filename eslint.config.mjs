import { createConfigForNuxt } from "@nuxt/eslint-config/flat";
import stylistic from "@stylistic/eslint-plugin";
import prettier from "eslint-config-prettier/flat";

const separateStatements = ["function", "multiline-const", "multiline-expression"];

export default createConfigForNuxt(
  {},
  { ignores: ["playwright-report/**", "test-results/**"] },

  {
    files: ["**/*.{ts,vue}"],
    rules: {
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/naming-convention": ["error", { selector: "typeLike", format: ["PascalCase"] }],
    },
  },

  {
    files: ["app/components/**/*.vue"],
    rules: {
      "vue/multi-word-component-names": "error",
    },
  },

  prettier,

  // Prettier preserves blank lines but doesn't insert them between statements.
  {
    files: ["**/*.{ts,vue,mjs}"],
    plugins: { "@stylistic": stylistic },
    rules: {
      "@stylistic/padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "import", next: "*" },
        { blankLine: "any", prev: "import", next: "import" },
        { blankLine: "always", prev: "*", next: separateStatements },
        { blankLine: "always", prev: separateStatements, next: "*" },
      ],
    },
  },

  {
    files: ["**/*.vue"],
    rules: { "vue/padding-line-between-blocks": ["error", "always"] },
  },
);
