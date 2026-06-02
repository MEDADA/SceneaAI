import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
});

const eslintConfig = [
  {
    ignores: [".next/**", "apps/**/.next*/**", "node_modules/**", "out/**", "dist/**", "build/**"],
  },
  ...compat.extends("next/core-web-vitals"),
];

export default eslintConfig;
