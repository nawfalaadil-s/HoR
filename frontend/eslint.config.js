// Developer: Nawfal Aadil S (Co-Founder)
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";

export default [
  { ignores: ["dist", "backup_unused", "playwright-report", "test-results"] },
  {
    files: ["vite.config.ts","vitest.config.ts","tailwind.config.ts","playwright.config.ts","e2e/**/*.ts"],
    languageOptions: { ecmaVersion: 2020, globals: { ...globals.node, ...globals.browser }, parser: tsParser },
    plugins: { "@typescript-eslint": tseslint },
    rules: {
      ...js.configs.recommended.rules,
      ...tseslint.configs.recommended.rules,
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-empty-object-type": "off",
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    ignores: ["vite.config.ts","vitest.config.ts","tailwind.config.ts","playwright.config.ts","e2e/**/*.ts"],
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
      "react-hooks/exhaustive-deps": "off",
      "react-refresh/only-export-components": "off",
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-empty-object-type": "off",
    },
  },
];
