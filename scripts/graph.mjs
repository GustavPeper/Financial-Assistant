import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const binary = resolve(".tools/graphify", process.platform === "win32" ? "Scripts/graphify.exe" : "bin/graphify");
const args = process.argv.slice(2);
execFileSync(existsSync(binary) ? binary : "graphify", args.length ? args : ["update", "."], {
  stdio: "inherit", windowsHide: true,
});
