import { Resend } from "resend";
import Twilio from "twilio";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";
import { buildEventAlertLines, buildEventSmsBody } from "./templates";
import type { EventRow } from "./types";

export type { EventRow } from "./types";

export type NotifyResult = {
  emailSent: number;
  emailFailed: number;
  smsSent: number;
  smsFailed: number;
  warning?: string;
};

export async function notifyGuardiansOfEvent(event: EventRow, teamId: string): Promise<NotifyResult> {
  const admin = createServiceClient();
  const resendKey = process.env.RESEND_API_KEY;
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_FROM_NUMBER;
  const fromEmail = process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev";

  const supabase = await createClient();

  const { data: teamPlayers } = await supabase.from("players").select("id").eq("team_id", teamId);
  const playerIds = (teamPlayers ?? []).map((p) => (p as { id: string }).id);
  if (playerIds.length === 0) {
    return { emailSent: 0, emailFailed: 0, smsSent: 0, smsFailed: 0 };
  }

  const { data: guardians } = await supabase
    .from("player_guardians")
    .select("user_id")
    .eq("status", "approved")
    .in("player_id", playerIds);

  const { data: staffRows } = await supabase
    .from("team_members")
    .select("user_id")
    .eq("team_id", teamId)
    .in("role", ["staff", "owner"]);

  const guardianIds = [...new Set((guardians ?? []).map((g) => (g as { user_id: string }).user_id))];
  const staffIds = [...new Set((staffRows ?? []).map((s) => (s as { user_id: string }).user_id))];
  const userIds = [...new Set([...guardianIds, ...staffIds])];

  if (userIds.length === 0) {
    return { emailSent: 0, emailFailed: 0, smsSent: 0, smsFailed: 0 };
  }

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, notify_email, notify_sms, phone_e164, notify_email_address")
    .in("id", userIds);

  const resend = resendKey ? new Resend(resendKey) : null;
  const twilioClient =
    twilioSid && twilioToken ? Twilio(twilioSid, twilioToken) : null;

  let emailSent = 0,
    emailFailed = 0,
    smsSent = 0,
    smsFailed = 0;
  let warning: string | undefined;

  if (!admin) {
    warning =
      "Set SUPABASE_SERVICE_ROLE_KEY in the server environment to resolve parent emails for notifications.";
  }

  const bodyLines = buildEventAlertLines(event);

  for (const pid of userIds) {
    const prof = profiles?.find((x) => x.id === pid);
    if (!prof) continue;

    let email: string | undefined;
    if (admin) {
      const { data, error } = await admin.auth.admin.getUserById(pid);
      if (!error) email = data.user.email ?? undefined;
    }

    if (prof.notify_email) {
      const to = prof.notify_email_address?.trim() || email;
      if (!to || !resend) {
        emailFailed += 1;
      } else {
        try {
          await resend.emails.send({
            from: fromEmail,
            to,
            subject: `Team schedule: ${event.title}`,
            text: bodyLines.join("\n"),
          });
          emailSent += 1;
          await supabase.from("notification_log").insert({
            event_id: event.id,
            team_id: teamId,
            channel: "email",
            recipient_user_id: pid,
            payload_summary: event.title.slice(0, 200),
          });
        } catch {
          emailFailed += 1;
        }
      }
    }

    if (prof.notify_sms && prof.phone_e164 && twilioClient && twilioFrom) {
      try {
        await twilioClient.messages.create({
          from: twilioFrom,
          to: prof.phone_e164,
          body: buildEventSmsBody(event),
        });
        smsSent += 1;
        await supabase.from("notification_log").insert({
          event_id: event.id,
          team_id: teamId,
          channel: "sms",
          recipient_user_id: pid,
          payload_summary: event.title.slice(0, 200),
        });
      } catch {
        smsFailed += 1;
      }
    } else if (prof.notify_sms && !prof.phone_e164) {
      smsFailed += 1;
    }
  }

  return { emailSent, emailFailed, smsSent, smsFailed, warning };
}
