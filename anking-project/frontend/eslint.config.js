import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";

export default [
  { ignores: ["dist"] },
  {
    files: ["vite.config.ts","vitest.config.ts","tailwind.config.ts"],
    languageOptions: { ecmaVersion: 2020, globals: globals.node, parser: tsParser },
    plugins: { "@typescript-eslint": tseslint },
    rules: {
      ...js.configs.recommended.rules,
      ...tseslint.configs.recommended.rules,
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    ignores: ["vite.config.ts","vitest.config.ts","tailwind.config.ts"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: { ...globals.browser, ...globals.node, React: "readonly" },
      parser: tsParser,
      parserOptions: { project: ["./tsconfig.json","./tsconfig.app.json"] },
    },
    plugins: {
      "react-hooks":    reactHooks,
      "react-refresh":  reactRefresh,
      "@typescript-eslint": tseslint,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...tseslint.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars":    ["warn", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any":   "warn",
      "@typescript-eslint/no-empty-object-type": "warn",
      "no-unused-vars": "warn",
    },
  },
];
