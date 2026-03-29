import webpush from "web-push";
import { createServiceClient } from "@/lib/supabase/admin";
import type { TeamChatMessage } from "@/lib/chat-types";

function configureWebPush() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT ?? "mailto:noreply@example.com";
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  return true;
}

type PushSubRow = {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

export async function dispatchChatPushNotifications(
  row: TeamChatMessage,
  teamId: string | null,
): Promise<{
  ok: boolean;
  skipped?: string;
  sent: number;
  failed: number;
}> {
  if (!configureWebPush()) {
    return { ok: true, skipped: "vapid_not_configured", sent: 0, failed: 0 };
  }

  const admin = createServiceClient();
  if (!admin) {
    return { ok: false, skipped: "no_service_role", sent: 0, failed: 0 };
  }

  if (!teamId) {
    return { ok: true, skipped: "no_team_id", sent: 0, failed: 0 };
  }

  const { data: teamPlayers } = await admin.from("players").select("id").eq("team_id", teamId);
  const playerIds = (teamPlayers ?? []).map((p) => (p as { id: string }).id);

  const [{ data: guardians }, { data: staffRows }] = await Promise.all([
    playerIds.length
      ? admin.from("player_guardians").select("user_id").eq("status", "approved").in("player_id", playerIds)
      : Promise.resolve({ data: [] as { user_id: string }[] }),
    admin.from("team_members").select("user_id").eq("team_id", teamId).in("role", ["staff", "owner"]),
  ]);

  const recipientIds = new Set<string>();
  for (const g of guardians ?? []) recipientIds.add((g as { user_id: string }).user_id);
  for (const s of staffRows ?? []) recipientIds.add((s as { user_id: string }).user_id);
  recipientIds.delete(row.author_id);

  if (recipientIds.size === 0) {
    return { ok: true, sent: 0, failed: 0 };
  }

  const { data: pushProfiles } = await admin
    .from("profiles")
    .select("id")
    .in("id", [...recipientIds])
    .eq("notify_push", true);

  const allowed = new Set((pushProfiles ?? []).map((p) => p.id as string));
  if (allowed.size === 0) {
    return { ok: true, sent: 0, failed: 0 };
  }

  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth")
    .in("user_id", [...allowed]);

  const list = (subs ?? []) as PushSubRow[];
  if (list.length === 0) {
    return { ok: true, sent: 0, failed: 0 };
  }

  const { data: teamRow } = await admin.from("teams").select("slug").eq("id", teamId).maybeSingle();
  const slug = (teamRow as { slug: string } | null)?.slug ?? "s-ball";
  const galleryBase = `/t/${slug}/gallery`;

  const title = row.team_media_id ? "New comment" : "Team hub";
  const body = `${row.author_display_name}: ${row.body.slice(0, 120)}${row.body.length > 120 ? "…" : ""}`;
  const url =
    row.team_media_id != null
      ? `${galleryBase}?media=${encodeURIComponent(row.team_media_id)}`
      : galleryBase;

  const payload = JSON.stringify({
    title,
    body,
    url,
    tag: `chat-${row.id}`,
  });

  let sent = 0;
  let failed = 0;

  for (const sub of list) {
    const pushSub = {
      endpoint: sub.endpoint,
      keys: { p256dh: sub.p256dh, auth: sub.auth },
    };
    try {
      await webpush.sendNotification(pushSub, payload, { TTL: 3600 });
      sent += 1;
    } catch (e: unknown) {
      failed += 1;
      const status =
        typeof e === "object" && e !== null && "statusCode" in e ? (e as { statusCode?: number }).statusCode : undefined;
      if (status === 404 || status === 410) {
        await admin.from("push_subscriptions").delete().eq("id", sub.id);
      }
    }
  }

  return { ok: true, sent, failed };
}
