import "server-only";
import { createClient } from "./client";

const cache = globalThis as typeof globalThis & { demoDb?: ReturnType<typeof createClient> };

export function database() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Missing DATABASE_URL");
  return cache.demoDb ??= createClient(url);
}
