import { saveEvent } from "../actions";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ teamSlug: string; id: string }>;
}) {
  const { teamSlug, id } = await params;
  const supabase = await createClient();
  const { data: ev } = await supabase.from("events").select("*").eq("id", id).single();
  if (!ev) notFound();

  const { data: slotRows } = await supabase
    .from("event_contribution_slots")
    .select("label, sort_order")
    .eq("event_id", id)
    .order("sort_order", { ascending: true });
  const contributionSlotsDefault = (slotRows ?? []).map((r) => r.label).join("\n");

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-bold">Edit event</h1>
      <form
        action={saveEvent.bind(null, teamSlug)}
        className="space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 pb-8 text-zinc-900 shadow-sm"
      >
        <input type="hidden" name="event_id" value={ev.id} />
        <div>
          <label className="text-sm font-medium">Title</label>
          <input name="title" required defaultValue={ev.title} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Start</label>
            <input
              name="start_at"
              type="datetime-local"
              required
              defaultValue={toLocalInput(ev.start_at)}
              className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium">End</label>
            <input
              name="end_at"
              type="datetime-local"
              required
              defaultValue={toLocalInput(ev.end_at)}
              className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Location</label>
          <input name="location" defaultValue={ev.location} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium">Arrive how many minutes early? (optional)</label>
          <input
            name="arrival_offset_minutes"
            type="number"
            min={0}
            step={1}
            defaultValue={ev.arrival_offset_minutes != null ? String(ev.arrival_offset_minutes) : ""}
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm font-medium">What to bring (optional)</label>
          <textarea
            name="what_to_bring"
            rows={2}
            defaultValue={ev.what_to_bring ?? ""}
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Bring list sign-ups (optional)</label>
          <p className="mt-0.5 text-xs text-zinc-600">
            One item per line. Families can claim a row on the schedule (e.g. snacks, tent, cooler).
          </p>
          <textarea
            name="contribution_slots"
            rows={4}
            defaultValue={contributionSlotsDefault}
            placeholder={"Cooler with ice\nTeam tent\nPaper goods"}
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Type</label>
          <select name="type" defaultValue={ev.type} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm">
            <option value="practice">Practice</option>
            <option value="game">Game</option>
            <option value="tournament">Tournament</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Opponent</label>
          <input name="opponent" defaultValue={ev.opponent ?? ""} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium">Notes</label>
          <textarea name="notes" rows={2} defaultValue={ev.notes ?? ""} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <fieldset className="space-y-2 rounded-lg border border-zinc-300 p-3">
          <legend className="px-1 text-sm font-medium">Are we updating the team?</legend>
          <p className="text-xs text-zinc-700">
            If yes, approved guardians and staff who opted in get email/SMS (per their account settings).
          </p>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="notify_team" value="yes" />
            Yes — updating the team (send alerts)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="notify_team" value="no" defaultChecked />
            No — not updating the team (save only)
          </label>
        </fieldset>
        <div className="sticky bottom-3 z-10 -mx-2 border-t border-zinc-200 bg-white px-2 pt-4 shadow-[0_-8px_24px_rgba(255,255,255,0.9)]">
          <button type="submit" className="btn-primary w-full py-3 text-base font-semibold">
            Save event
          </button>
        </div>
      </form>
    </div>
  );
}
