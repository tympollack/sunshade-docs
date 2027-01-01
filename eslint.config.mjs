import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { react } from "@digitalcanopy/eslint-config/react";
import { staged } from "@digitalcanopy/eslint-config/staged";

// Ecosystem lint rollout migration (2026-12): eslint-config-next composition
// preserved, shared strict config layered in, staged burndown last so its
// severities win. Ratchet lives in the lint script (--max-warnings N).
// Explicit react version: eslint-plugin-react 7.x crashes on eslint 10
// during version detection (context.getFilename removal) — pinning bypasses
// detection entirely. Documented in docs/sunshade-docs lint-toolchain.
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...react,
  staged,
  {
    settings: { react: { version: "19.3.1" } },
  },
  globalIgnores([
    ".next/**",
    // Fumadocs generated output (.source) — dot-dirs are already implicit
    // ignores in flat config, but explicit is fragile-proof: an explicit
    // path argument or a config change must never pull generated files
    // (with their @ts-nocheck headers) into the lint surface.
    ".source/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
