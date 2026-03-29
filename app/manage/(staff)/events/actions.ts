"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { notifyGuardiansOfEvent } from "@/lib/notifications";

export async function saveEvent(formData: FormData) {
  const staff = await requireStaff();
  if (!staff) redirect("/login");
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

  let rowId = eventId;
  if (eventId) {
    const { error } = await supabase
      .from("events")
      .update({ title, start_at, end_at, location, type, notes, opponent, updated_at: new Date().toISOString() })
      .eq("id", eventId);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await supabase
      .from("events")
      .insert({ title, start_at, end_at, location, type, notes, opponent })
      .select("id, title, start_at, end_at, location, type, opponent")
      .single();
    if (error) throw new Error(error.message);
    rowId = data.id;
  }

  revalidatePath("/schedule");
  revalidatePath("/manage");
  revalidatePath("/manage/events");
  revalidateTag("events", "max");

  const params = new URLSearchParams();
  params.set("saved", "1");
  params.set("notify", notify ? "1" : "0");

  if (notify && rowId) {
    const { data: ev } = await supabase
      .from("events")
      .select("id, title, start_at, end_at, location, type, opponent")
      .eq("id", rowId)
      .single();
    if (ev) {
      const r = await notifyGuardiansOfEvent(ev);
      params.set("em_ok", String(r.emailSent));
      params.set("em_fail", String(r.emailFailed));
      params.set("sms_ok", String(r.smsSent));
      params.set("sms_fail", String(r.smsFailed));
      if (r.warning) params.set("warn", r.warning);
    }
  }

  redirect(`/manage/events?${params.toString()}`);
}
