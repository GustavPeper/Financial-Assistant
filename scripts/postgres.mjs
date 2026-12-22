import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";

// A separate native cluster avoids modifying a pre-existing Windows service.
// Keep the cluster out of OneDrive and the repository.
const home = join(process.env.LOCALAPPDATA || homedir(), "Sparrum", "postgres");
const data = join(home, "data");
const passwordFile = join(home, "password");
const port = "55432";
const user = "sparrum";
const db = "financial_assistant";
const win = process.platform === "win32";
const defaultBin = join(process.env.ProgramFiles || "C:/Program Files", "PostgreSQL", "19", "bin");
const bin = process.env.PG_BIN || (win && existsSync(defaultBin) ? defaultBin : "");
const tool = name => join(bin, name + (win ? ".exe" : ""));
const run = (name, args, options = {}) => execFileSync(tool(name), args, {
  stdio: "inherit", windowsHide: true, ...options,
});

const action = process.argv[2];
if (action === "stop") {
  run("pg_ctl", ["stop", "-D", data, "-m", "fast", "-w"]);
} else if (action === "start") {
  mkdirSync(home, { recursive: true, mode: 0o700 });
  if (!existsSync(join(data, "PG_VERSION"))) {
    if (!existsSync(passwordFile)) {
      writeFileSync(passwordFile, randomBytes(32).toString("hex"), { mode: 0o600, flag: "wx" });
    }
    run("initdb", ["-D", data, "-U", user, "-E", "UTF8", "--locale=C",
      "--auth=scram-sha-256", "--pwfile=" + passwordFile]);
  }
  const status = spawnSync(tool("pg_ctl"), ["status", "-D", data], { windowsHide: true });
  if (status.status === 3) {
    run("pg_ctl", ["start", "-D", data, "-l", join(home, "server.log"), "-w",
      "-o", "-h 127.0.0.1 -p " + port]);
  } else if (status.status !== 0) {
    throw status.error ?? new Error("Cannot determine local PostgreSQL status.");
  }
  const password = readFileSync(passwordFile, "utf8").trim();
  const env = { ...process.env, PGPASSWORD: password };
  const connection = ["-w", "-h", "127.0.0.1", "-p", port, "-U", user];
  const found = run("psql", [...connection, "-XAt", "-d", "postgres", "-c",
    "SELECT 1 FROM pg_database WHERE datname = 'financial_assistant'"],
    { env, stdio: "pipe", encoding: "utf8" }).trim();
  if (!found) run("createdb", [...connection, db], { env });
  const url = "postgresql://" + user + ":" + password + "@127.0.0.1:" + port + "/" + db;
  if (!existsSync(".env")) {
    writeFileSync(".env", "DATABASE_URL=" + url + "\nDIRECT_URL=" + url + "\n",
      { mode: 0o600, flag: "wx" });
  }
  console.log("Local PostgreSQL ready on port " + port);
} else {
  throw new Error("Expected start or stop");
}
