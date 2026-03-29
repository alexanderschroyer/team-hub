"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { isValidNotificationEmail } from "@/lib/is-valid-email";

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
  const code = (formData.get("invite_code") as string)?.trim();
  if (!code) redirect("/account?linkerr=missing");
  const supabase = await createClient();
  const { data: player } = await supabase.from("players").select("id").eq("invite_code", code).maybeSingle();
  if (!player) redirect("/account?linkerr=invalid");
  const { error } = await supabase.from("player_guardians").insert({
    player_id: player.id,
    user_id: user.id,
    status: "pending",
  });
  if (error) {
    if (error.code === "23505") redirect("/account?linkerr=duplicate");
    redirect(`/account?linkerr=${encodeURIComponent(error.message)}`);
  }
  revalidatePath("/account");
  redirect("/account?link=ok");
}
