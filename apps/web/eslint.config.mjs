import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
export default [
  ...next,
  ...ts,
  {
    files: ["src/app/**/*"],
    rules: {
      "no-restricted-imports": ["error", { patterns: ["@/features/*/*/*","@/features/*/schema","@/features/*/actions","@/features/*/worker"] }],
    },
  },
];
