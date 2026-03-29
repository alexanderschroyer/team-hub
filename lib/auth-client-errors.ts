/** Maps browser fetch failures (often Safari: "Load failed") to actionable text. */
export function messageForAuthClientFailure(error: unknown): string | null {
  if (!(error instanceof Error)) return null;
  const m = error.message;
  if (
    m === "Load failed" ||
    m.includes("Load failed") ||
    m.includes("Failed to fetch") ||
    m.includes("NetworkError") ||
    m.includes("Network request failed")
  ) {
    return (
      "Could not reach Supabase from the browser. Use your real Project URL and anon key in .env.local (not placeholders), restart the dev server, then try again. " +
      "In development, open /api/dev/supabase-reachability to see whether the server can reach Auth. " +
      "If that passes but the browser still fails, try Chrome, disable VPN or iCloud Private Relay, and use the same host you started the dev server on (localhost vs 127.0.0.1)."
    );
  }
  return null;
}
