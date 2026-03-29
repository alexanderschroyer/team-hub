"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { isValidNotificationEmail } from "@/lib/is-valid-email";

type GuardianLinkErr = "missing" | "invalid" | "duplicate" | "ambiguous";

async function runGuardianInviteForUser(
  userId: string,
  rawCode: string,
  teamSlug?: string | null
): Promise<{ ok: true } | { ok: false; linkerr: GuardianLinkErr | string }> {
  const supabase = await createClient();
  const code = rawCode.trim();
  if (!code) return { ok: false, linkerr: "missing" };
  const slug = (teamSlug ?? "").trim();
  const { data: rows, error: rpcErr } = await supabase.rpc("resolve_guardian_invite", {
    p_code: code,
    p_team_slug: slug.length > 0 ? slug : null,
  });
  if (rpcErr) return { ok: false, linkerr: rpcErr.message };
  const ids = (rows ?? []) as { player_id: string }[];
  if (ids.length === 0) return { ok: false, linkerr: "invalid" };
  if (ids.length > 1) return { ok: false, linkerr: "ambiguous" };
  const playerId = ids[0].player_id;
  const { error } = await supabase.from("player_guardians").insert({
    player_id: playerId,
    user_id: userId,
    status: "pending",
  });
  if (error) {
    if (error.code === "23505") return { ok: false, linkerr: "duplicate" };
    return { ok: false, linkerr: error.message };
  }
  return { ok: true };
}

function redirectAccountGuardianResult(
  result: { ok: true } | { ok: false; linkerr: GuardianLinkErr | string },
  returnStepLink: boolean
) {
  const base = new URLSearchParams();
  if (returnStepLink) base.set("step", "link");
  if (!result.ok) {
    base.set("linkerr", result.linkerr);
    redirect(`/account?${base.toString()}`);
  }
  base.set("link", "ok");
  redirect(`/account?${base.toString()}`);
}

/** For client flows after signup/login; uses the current session only. */
export async function submitGuardianInviteForSession(code: string, teamSlug?: string | null) {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, error: "unauthorized" as const };
  const result = await runGuardianInviteForUser(user.id, code, teamSlug);
  if (result.ok) {
    revalidatePath("/account");
    return { ok: true as const };
  }
  return { ok: false as const, error: result.linkerr };
}

export async function updateNotificationPrefs(formData: FormData) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  const notify_email = formData.get("notify_email") === "on";
  const notify_sms = formData.get("notify_sms") === "on";
  const phone_e164 = (formData.get("phone_e164") as string)?.trim() || null;
  const target = formData.get("notify_email_target");
  const useOther = target === "other";
  const rawOther = (formData.get("notify_email_address") as string)?.trim() ?? "";

  const { data: existingProf } = await supabase
    .from("profiles")
    .select("notify_email_address")
    .eq("id", user.id)
    .maybeSingle();

  let notify_email_address: string | null = null;
  if (!useOther) {
    notify_email_address = null;
  } else if (rawOther) {
    if (!isValidNotificationEmail(rawOther)) redirect("/account?err=invalid_email");
    notify_email_address = rawOther;
  } else if (notify_email) {
    redirect("/account?err=missing_alert_email");
  } else {
    notify_email_address = existingProf?.notify_email_address ?? null;
  }
  const patch = {
    notify_email,
    notify_sms,
    phone_e164,
    notify_email_address,
    sms_opt_in_at: notify_sms ? new Date().toISOString() : null,
  };

  const { data: updated, error: updateError } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", user.id)
    .select("id");

  if (updateError) {
    redirect(`/account?err=${encodeURIComponent(updateError.message)}`);
  }
  if (updated && updated.length > 0) {
    revalidatePath("/account");
    redirect("/account?prefs=saved");
  }

  const meta = user.user_metadata as { display_name?: string } | null | undefined;
  const display_name =
    (typeof meta?.display_name === "string" && meta.display_name) ||
    user.email?.split("@")[0] ||
    null;

  const { error: insertError } = await supabase.from("profiles").insert({
    id: user.id,
    display_name,
    role: "parent",
    ...patch,
  });

  if (insertError) {
    if (insertError.code === "23505") {
      const { error: retryErr } = await supabase.from("profiles").update(patch).eq("id", user.id);
      if (retryErr) redirect(`/account?err=${encodeURIComponent(retryErr.message)}`);
      revalidatePath("/account");
      redirect("/account?prefs=saved");
    }
    redirect(`/account?err=${encodeURIComponent(insertError.message)}`);
  }
  revalidatePath("/account");
  redirect("/account?prefs=saved");
}

export async function updateNotifyPush(enabled: boolean) {
  const user = await getSessionUser();
  if (!user) return;
  const supabase = await createClient();
  await supabase.from("profiles").update({ notify_push: enabled }).eq("id", user.id);
  revalidatePath("/account");
}

export async function requestGuardianLink(formData: FormData) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const code = (formData.get("invite_code") as string) ?? "";
  const teamSlug = (formData.get("team_slug") as string) ?? "";
  const returnStepLink = formData.get("return_step") === "link";
  const result = await runGuardianInviteForUser(user.id, code, teamSlug);
  if (result.ok) revalidatePath("/account");
  redirectAccountGuardianResult(result, returnStepLink);
}

export async function ensureCalendarFeedToken() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  const token = randomUUID();
  const { error } = await supabase.from("profiles").update({ calendar_feed_token: token }).eq("id", user.id);
  if (error) redirect(`/account?err=${encodeURIComponent(error.message)}`);
  revalidatePath("/account");
  redirect("/account?cal=on");
}

export async function revokeCalendarFeedToken() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ calendar_feed_token: null }).eq("id", user.id);
  if (error) redirect(`/account?err=${encodeURIComponent(error.message)}`);
  revalidatePath("/account");
  redirect("/account?cal=off");
}
