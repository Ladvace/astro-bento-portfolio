import eslintPluginAstro from "eslint-plugin-astro";
import jsxA11y from "eslint-plugin-jsx-a11y";
import globals from "globals";
import tseslint from "typescript-eslint";

const sharedRules = {
  "no-console": ["warn", { allow: ["error", "warn"] }],
  "no-debugger": "error",
  ...jsxA11y.configs.recommended.rules,
};

export default [
  ...eslintPluginAstro.configs.base,
  ...eslintPluginAstro.configs.recommended,
  {
    files: ["**/*.{js,mjs,astro}"],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: { "jsx-a11y": jsxA11y },
    rules: {
      ...sharedRules,
      "no-unused-vars": "warn",
      "no-undef": "error",
      "astro/no-unused-define-vars-in-style": "error",
      "astro/valid-compile": "error",
    },
  },
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: ["**/*.{ts,tsx}"],
  })),
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "jsx-a11y": jsxA11y },
    rules: sharedRules,
  },
];
