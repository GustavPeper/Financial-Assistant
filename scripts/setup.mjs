import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

function npm(...args) {
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], { stdio: "inherit" });
}

npm(existsSync("package-lock.json") ? "ci" : "install");
npm("run", "db:generate");
if (!existsSync(".env") || readFileSync(".env", "utf8").includes("@127.0.0.1:55432/financial_assistant")) {
  npm("run", "db:start");
}
const config = parseEnv(readFileSync(".env", "utf8"));
for (const name of ["DIRECT_URL", "DATABASE_URL"]) {
  const url = new URL(process.env[name] || config[name]);
  if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
      url.pathname !== "/financial_assistant" || url.search) {
    throw new Error("Automatic setup only targets a local financial_assistant database without URL options.");
  }
}
npm("run", "db:deploy");
npm("run", "db:seed");
npm("run", "db:verify");
npm("run", "check");
console.log("Ready. Start with npm run dev.");
