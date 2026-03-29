import { NextResponse } from "next/server";
import type { TeamChatMessage } from "@/lib/chat-types";
import { dispatchChatPushNotifications } from "@/lib/push/dispatch-chat-message";

type WebhookBody = {
  type?: string;
  table?: string;
  record?: Record<string, unknown>;
  /** Some webhook versions use `new` instead of `record`. */
  new?: Record<string, unknown>;
};

function parseRecord(raw: Record<string, unknown>): TeamChatMessage | null {
  const id = typeof raw.id === "string" ? raw.id : null;
  const author_id = typeof raw.author_id === "string" ? raw.author_id : null;
  const author_display_name =
    typeof raw.author_display_name === "string" ? raw.author_display_name : "Member";
  const body = typeof raw.body === "string" ? raw.body : null;
  const created_at = typeof raw.created_at === "string" ? raw.created_at : null;
  const team_media_id =
    raw.team_media_id === null || raw.team_media_id === undefined
      ? null
      : typeof raw.team_media_id === "string"
        ? raw.team_media_id
        : null;
  const team_id = typeof raw.team_id === "string" ? raw.team_id : null;
  if (!id || !author_id || !body || !created_at) return null;
  return {
    id,
    author_id,
    author_display_name,
    body,
    created_at,
    team_media_id,
    team_id,
  };
}

export async function POST(request: Request) {
  const secret = process.env.CHAT_PUSH_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: WebhookBody;
  try {
    body = (await request.json()) as WebhookBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const record = body.record ?? body.new;
  if (body.type !== "INSERT" || body.table !== "team_chat_messages" || !record) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const row = parseRecord(record);
  if (!row) {
    return NextResponse.json({ error: "Bad record" }, { status: 400 });
  }

  const result = await dispatchChatPushNotifications(row, row.team_id ?? null);
  return NextResponse.json(result);
}
