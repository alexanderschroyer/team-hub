const VIDEO_ID_RE = /(?:v=|\/embed\/|youtu\.be\/|\/live\/)([a-zA-Z0-9_-]{11})\b/;
const CHANNEL_ID_RE = /\/channel\/(UC[a-zA-Z0-9_-]{22})/;
const CHANNEL_ID_STANDALONE = /^UC[a-zA-Z0-9_-]{22}$/;

export function parseYoutubeVideoId(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  const m = s.match(VIDEO_ID_RE);
  if (m?.[1]) return m[1];
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  return null;
}

export function parseYoutubeChannelId(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  if (CHANNEL_ID_STANDALONE.test(s)) return s;
  const m = s.match(CHANNEL_ID_RE);
  if (m?.[1]) return m[1];
  return null;
}
