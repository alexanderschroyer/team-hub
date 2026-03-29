import "server-only";

import { appendFileSync } from "fs";

const PATH = "/Users/DeSchroyer/workspace/sball-site/.cursor/debug-e6966c.log";

/** Debug NDJSON line for Cursor agent session e6966c (no secrets / PII). */
export function agentDebugLog(entry: {
  location: string;
  message: string;
  data?: Record<string, unknown>;
  hypothesisId?: string;
  runId?: string;
}) {
  try {
    const line =
      JSON.stringify({
        sessionId: "e6966c",
        timestamp: Date.now(),
        ...entry,
      }) + "\n";
    appendFileSync(PATH, line);
  } catch {
    /* ignore */
  }
}
