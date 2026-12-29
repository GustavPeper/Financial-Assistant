import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const binary = resolve(root, ".tools/graphify", process.platform === "win32" ? "Scripts/graphify.exe" : "bin/graphify");
const args = process.argv.slice(2);
const result = spawnSync(existsSync(binary) ? binary : "graphify", args.length ? args : ["update", "."], {
  cwd: root, stdio: "inherit", windowsHide: true,
});
if (result.error) throw result.error;
// Claude uses status 2 to distinguish a blocked action from a hook failure.
process.exitCode = result.status ?? 1;
