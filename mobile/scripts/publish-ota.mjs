import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const mobileDir = path.resolve(__dirname, "..");
const repoRoot = path.resolve(mobileDir, "..");

const appJson = JSON.parse(fs.readFileSync(path.join(mobileDir, "app.json"), "utf-8"));
const runtimeVersion = String(appJson?.expo?.runtimeVersion || appJson?.expo?.version || "1.0.0");
const outDir = path.join(repoRoot, "ota-bundles", runtimeVersion);

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

console.log(`Exporting OTA bundle for runtimeVersion ${runtimeVersion}...`);
execSync(`npx expo export -p android -p ios --output-dir "${outDir}"`, {
  cwd: mobileDir,
  stdio: "inherit",
});

const configRaw = execSync("npx expo config --json --type public", {
  cwd: mobileDir,
  encoding: "utf-8",
});
fs.writeFileSync(path.join(outDir, "expoConfig.json"), configRaw);

// Persist the publish timestamp so serverless hosts (e.g. Vercel, where fs mtime is frozen to 2018)
// still serve an accurate createdAt newer than previously built APKs/bundles.
fs.writeFileSync(
  path.join(outDir, "publish-meta.json"),
  JSON.stringify(
    {
      runtimeVersion,
      createdAt: new Date().toISOString(),
    },
    null,
    2
  )
);

console.log(`\nOTA bundle ready at: ${outDir}`);
console.log("Deploy or restart the web server to serve this update to mobile clients.");
