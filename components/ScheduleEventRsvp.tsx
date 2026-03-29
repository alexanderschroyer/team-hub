"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveEventRsvp } from "@/lib/save-event-rsvp-action";

type Status = "in" | "out" | "maybe";

export function ScheduleEventRsvp({
  eventId,
  teamSlug,
  players,
  initialByPlayer,
}: {
  eventId: string;
  teamSlug: string;
  players: { id: string; first_name: string }[];
  initialByPlayer: Record<string, Status | undefined>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [local, setLocal] = useState<Record<string, Status | undefined>>(() => ({ ...initialByPlayer }));
  const [err, setErr] = useState<string | null>(null);

  if (players.length === 0) return null;

  function setRsvp(playerId: string, status: Status) {
    setErr(null);
    setLocal((s) => ({ ...s, [playerId]: status }));
    startTransition(async () => {
      const r = await saveEventRsvp(eventId, playerId, status, teamSlug);
      if (!r.ok) {
        setErr(r.error === "sign_in" ? "Sign in again to save." : "Could not save RSVP.");
        router.refresh();
        return;
      }
      router.refresh();
    });
  }

  const btn =
    "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50";
  const activeIn = "border-emerald-600 bg-emerald-50 text-emerald-900";
  const activeOut = "border-red-400 bg-red-50 text-red-900";
  const activeMaybe = "border-amber-500 bg-amber-50 text-amber-950";
  const idle = "border-zinc-300 bg-white text-zinc-800 hover:border-zinc-500";

  return (
    <div className="mt-3 border-t border-zinc-200 pt-3">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Your RSVP</p>
      {err ? (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {err}
        </p>
      ) : null}
      <ul className="mt-2 space-y-2">
        {players.map((p) => {
          const cur = local[p.id];
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-2">
              <span className="min-w-[4rem] text-sm text-zinc-800">{p.first_name}</span>
              <span className="flex flex-wrap gap-1">
                <button
                  type="button"
                  disabled={pending}
                  className={`${btn} ${cur === "in" ? activeIn : idle}`}
                  onClick={() => setRsvp(p.id, "in")}
                >
                  In
                </button>
                <button
                  type="button"
                  disabled={pending}
                  className={`${btn} ${cur === "out" ? activeOut : idle}`}
                  onClick={() => setRsvp(p.id, "out")}
                >
                  Out
                </button>
                <button
                  type="button"
                  disabled={pending}
                  className={`${btn} ${cur === "maybe" ? activeMaybe : idle}`}
                  onClick={() => setRsvp(p.id, "maybe")}
                >
                  Maybe
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
