"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaffForTeamSlug } from "@/lib/team-server";
import { notifyGuardiansOfEvent } from "@/lib/notifications";

export async function saveEvent(teamSlug: string, formData: FormData) {
  const { team } = await requireStaffForTeamSlug(teamSlug);
  const supabase = await createClient();
  const eventId = (formData.get("event_id") as string) || "";
  const title = (formData.get("title") as string).trim();
  const start_at = new Date(formData.get("start_at") as string).toISOString();
  const end_at = new Date(formData.get("end_at") as string).toISOString();
  const location = (formData.get("location") as string) || "";
  const type = (formData.get("type") as string) || "practice";
  const notes = (formData.get("notes") as string) || "";
  const opponent = (formData.get("opponent") as string)?.trim() || null;
  const notify = (formData.get("notify_team") as string) === "yes";

  const arrivalRaw = (formData.get("arrival_offset_minutes") as string)?.trim() ?? "";
  const arrival_offset_minutes =
    arrivalRaw === ""
      ? null
      : (() => {
          const n = Number.parseInt(arrivalRaw, 10);
          return Number.isFinite(n) ? n : null;
        })();

  const whatRaw = (formData.get("what_to_bring") as string) ?? "";
  const what_to_bring = whatRaw.trim() === "" ? null : whatRaw.trim();

  const eventPayload = {
    title,
    start_at,
    end_at,
    location,
    type,
    notes,
    opponent,
    arrival_offset_minutes,
    what_to_bring,
    team_id: team.id,
  };

  let rowId = eventId;
  if (eventId) {
    const { error } = await supabase
      .from("events")
      .update({ ...eventPayload, updated_at: new Date().toISOString() })
      .eq("id", eventId)
      .eq("team_id", team.id);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await supabase
      .from("events")
      .insert(eventPayload)
      .select("id, title, start_at, end_at, location, type, opponent")
      .single();
    if (error) throw new Error(error.message);
    rowId = data.id;
  }

  const contribRaw = (formData.get("contribution_slots") as string) ?? "";
  const lines = contribRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const { error: slotDelErr } = await supabase
    .from("event_contribution_slots")
    .delete()
    .eq("event_id", rowId)
    .eq("team_id", team.id);
  if (slotDelErr) throw new Error(slotDelErr.message);
  if (lines.length > 0) {
    const now = new Date().toISOString();
    const rows = lines.map((label, i) => ({
      event_id: rowId,
      team_id: team.id,
      label,
      sort_order: i,
      updated_at: now,
    }));
    const { error: slotInsErr } = await supabase.from("event_contribution_slots").insert(rows);
    if (slotInsErr) throw new Error(slotInsErr.message);
  }

  const tb = `/t/${teamSlug}`;
  revalidatePath(`${tb}/schedule`);
  revalidatePath(`${tb}/manage`);
  revalidatePath(`${tb}/dashboard`);
  revalidatePath(`${tb}/manage/events`);
  revalidateTag("events", "max");
  revalidateTag(`events-${teamSlug}`, "max");

  const params = new URLSearchParams();
  params.set("saved", "1");
  params.set("notify", notify ? "1" : "0");

  if (notify && rowId) {
    const { data: ev } = await supabase
      .from("events")
      .select("id, title, start_at, end_at, location, type, opponent")
      .eq("id", rowId)
      .eq("team_id", team.id)
      .single();
    if (ev) {
      const r = await notifyGuardiansOfEvent(ev, team.id);
      params.set("em_ok", String(r.emailSent));
      params.set("em_fail", String(r.emailFailed));
      params.set("sms_ok", String(r.smsSent));
      params.set("sms_fail", String(r.smsFailed));
      if (r.warning) params.set("warn", r.warning);
    }
  }

  redirect(`${tb}/manage/events?${params.toString()}`);
}
