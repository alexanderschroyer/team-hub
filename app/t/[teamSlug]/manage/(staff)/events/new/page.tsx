import { saveEvent } from "../actions";

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default async function NewEventPage({ params }: { params: Promise<{ teamSlug: string }> }) {
  const { teamSlug } = await params;
  const now = new Date();
  const start = toLocalInput(now.toISOString());
  const end = toLocalInput(new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString());

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-bold">New event</h1>
      <form
        action={saveEvent.bind(null, teamSlug)}
        className="space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 pb-8 text-zinc-900 shadow-sm"
      >
        <div>
          <label className="text-sm font-medium">Title</label>
          <input name="title" required className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Start</label>
            <input
              name="start_at"
              type="datetime-local"
              required
              defaultValue={start}
              className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium">End</label>
            <input
              name="end_at"
              type="datetime-local"
              required
              defaultValue={end}
              className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Location</label>
          <input name="location" className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium">Arrive how many minutes early? (optional)</label>
          <input
            name="arrival_offset_minutes"
            type="number"
            min={0}
            step={1}
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm font-medium">What to bring (optional)</label>
          <textarea
            name="what_to_bring"
            rows={2}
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
            placeholder={"Cooler with ice\nTeam tent\nPaper goods"}
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Type</label>
          <select name="type" className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm">
            <option value="practice">Practice</option>
            <option value="game">Game</option>
            <option value="tournament">Tournament</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Opponent (games)</label>
          <input name="opponent" className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium">Notes</label>
          <textarea name="notes" rows={2} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <fieldset className="space-y-2 rounded-lg border border-zinc-300 p-3">
          <legend className="px-1 text-sm font-medium">Are we updating the team?</legend>
          <p className="text-xs text-zinc-700">
            If yes, approved guardians and staff who opted in get email/SMS (per their account settings).
          </p>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="notify_team" value="yes" defaultChecked />
            Yes — updating the team (send alerts)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="notify_team" value="no" />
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
