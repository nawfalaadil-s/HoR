import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, "..");
const viteBin = path.join(frontendDir, "node_modules", "vite", "bin", "vite.js");

const result = spawnSync(process.execPath, [viteBin, "build"], {
  cwd: frontendDir,
  stdio: "inherit",
  env: {
    ...process.env,
    CAPACITOR_BUILD: "true",
  },
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
