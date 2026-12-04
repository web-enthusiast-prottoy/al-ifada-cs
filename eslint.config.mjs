import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  { files: ["prisma/*.js"], rules: { "@typescript-eslint/no-require-imports": "off" } },
  globalIgnores(["mobile/**", "graphify-out/**", "ota-bundles/**", "next-env.d.ts"]),
]);
