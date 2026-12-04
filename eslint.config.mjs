import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: ["node_modules/**", ".next/**", "out/**", "next-env.d.ts", "video/**", "docs/archive/evidence/**", "scratchpad/**", ".claude/worktrees/**", "marketing/**", "design-proposals/**", "design-references/**", "video-hf/**"],
  },
];

export default eslintConfig;
