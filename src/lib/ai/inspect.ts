import "server-only";
import type { run } from "./service";
type RecordOfRun = {
  at: string;
  profile: string;
  trace: Awaited<ReturnType<typeof run>>["trace"];
};
const cache = globalThis as typeof globalThis & {
  sparrumTraces?: RecordOfRun[];
};

export function traces() {
  if (process.env.NODE_ENV !== "development")
    return [];
  return cache.sparrumTraces ??= [];
}

export function record(profile: string, trace: RecordOfRun["trace"]) {
  if (process.env.NODE_ENV !== "development")
    return;
  const recent = traces();
  const redacted = JSON.stringify(trace).replace(/sk-[\w-]{8,}/g, "[redacted]");
  recent.unshift({ profile, at: new Date().toISOString(), trace: JSON.parse(redacted) });
  recent.splice(12);
}
