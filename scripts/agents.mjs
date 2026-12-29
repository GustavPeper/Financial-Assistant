import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const failed = [];
async function step(name, work) {
  console.log("\nSetting up " + name);
  try {
    await work();
  } catch (error) {
    console.error(name, error.message);
    failed.push(name);
  }
}
function run(command, ...args) {
  execFileSync(command, args, { stdio: "inherit", windowsHide: true });
}
const npm = (...args) => run(process.execPath, process.env.npm_execpath, ...args);
const npx = (...args) => npm("exec", "--yes", "--", ...args);
const win = process.platform === "win32";
mkdirSync(".tools", { recursive: true });

await step("Graphify", () => {
  const dir = ".tools/graphify";
  const python = resolve(dir, win ? "Scripts/python.exe" : "bin/python");
  if (!existsSync(python)) run(win ? "python" : "python3", "-m", "venv", dir);
  run(python, "-m", "pip", "install", "graphifyy");
  const graph = (...args) => run(process.execPath, "scripts/graph.mjs", ...args);
  // The upstream installers also rewrite root instructions and Claude hooks.
  cpSync(".codex/skills/graphify", ".claude/skills/graphify", { recursive: true, force: false });
  graph("update", ".");
});

const { skills: locked } = JSON.parse(readFileSync("skills-lock.json", "utf8"));
for (const [source, ...skills] of [
  ["obra/superpowers", "*"],
  ["pbakaus/impeccable", "impeccable"],
  ["emilkowalski/skills", "emil-design-eng", "review-animations"],
  ["nextlevelbuilder/ui-ux-pro-max-skill", "ui-ux-pro-max"],
  ["anthropics/skills", "frontend-design"],
  ["forrestchang/andrej-karpathy-skills", "karpathy-guidelines"],
  ["prisma/skills", "prisma-cli", "prisma-client-api", "prisma-orm-setup"],
  ["superdesigndev/superdesign-skill", "superdesign"],
]) {
  await step(source, () => {
    const agents = source === "obra/superpowers" && process.argv.includes("--codex-superpowers")
      ? ["claude-code"] : ["codex", "claude-code"];
    // Keep review-animations available even after its upstream merger.
    const entry = locked[skills[0] === "*" ? "using-superpowers" : skills[0]];
    const target = entry?.source === source && entry.commit ? source + "@" + entry.commit : source;
    npx("skills@1.12.2", "add", target, "--skill", ...skills, "--agent", ...agents, "--copy", "-y");
  });
}

await step("Superdesign CLI", () => npm("install", "--prefix", ".tools", "@superdesign/cli"));
await step("Playwright", () => {
  npm("install", "--prefix", ".tools", "@playwright/cli");
  const manifest = ".tools/node_modules/@playwright/cli/package.json";
  const { bin } = JSON.parse(readFileSync(manifest, "utf8"));
  const cli = (...args) => run(process.execPath, resolve(".tools/node_modules/@playwright/cli",
    typeof bin === "string" ? bin : bin["playwright-cli"]), ...args);
  cli("install", "--skills=agents");
  cli("install", "--skills");
  npx("playwright", "install", "chromium");
});

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(90000) });
  if (!response.ok) throw new Error(url + " returned " + response.status);
  return Buffer.from(await response.arrayBuffer());
}

await step("fastsh", async () => {
  if (!win || !["x64", "arm64"].includes(process.arch)) throw new Error("Windows x64 or ARM64 required");
  const name = "fastsh-windows-" + (process.arch === "x64" ? "x86_64" : "arm64") + ".exe";
  const base = "https://github.com/QwinkleTee/fastsh/releases/latest/download/";
  const sums = (await download(base + "SHA256SUMS.txt")).toString();
  const expected = sums.split(/\r?\n/).find(line => line.trim().endsWith(name))?.trim().split(/\s+/)[0];
  const bytes = await download(base + name);
  if (createHash("sha256").update(bytes).digest("hex") !== expected?.toLowerCase()) {
    throw new Error("Release checksum missing or incorrect");
  }
  const command = resolve(".tools/fastsh.exe");
  writeFileSync(command, bytes);
  run(command, "--version");
  const args = ["mcp", "--root", process.cwd()];
  const json = ".mcp.json";
  const config = existsSync(json) ? JSON.parse(readFileSync(json, "utf8")) : {};
  config.mcpServers ??= {};
  if (!config.mcpServers.fastsh) {
    config.mcpServers.fastsh = { command, args };
    writeFileSync(json, JSON.stringify(config, null, 2) + "\n");
  }
  mkdirSync(".codex", { recursive: true });
  const toml = ".codex/config.toml";
  const previous = existsSync(toml) ? readFileSync(toml, "utf8") : "";
  if (!previous.includes("mcp_servers.fastsh")) {
    writeFileSync(toml, previous + "\n[mcp_servers.fastsh]\ncommand = " +
      JSON.stringify(command) + "\nargs = " + JSON.stringify(args) + "\n");
  }
});

if (failed.length) {
  console.error("Incomplete setup for " + failed.join(", "));
  process.exitCode = 1;
} else {
  console.log("Restart your agents and verify skill discovery and fastsh MCP.");
}
