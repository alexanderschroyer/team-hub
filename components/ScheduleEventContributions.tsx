"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { claimContributionSlot, releaseContributionSlot } from "@/lib/save-event-contribution-action";

type Variant = "schedule" | "dashboard";

export function ScheduleEventContributions({
  teamSlug,
  slots,
  claimBySlotId,
  currentUserId,
  canInteract,
  variant = "schedule",
}: {
  teamSlug: string;
  slots: { id: string; label: string }[];
  claimBySlotId: Record<string, { claimedBy: string; displayName: string }>;
  currentUserId: string;
  canInteract: boolean;
  variant?: Variant;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  if (slots.length === 0) return null;

  const isDash = variant === "dashboard";
  const labelCls = isDash ? "text-zinc-200" : "text-zinc-800";
  const metaCls = isDash ? "text-zinc-500" : "text-zinc-500";
  const borderCls = isDash ? "border-zinc-600/50" : "border-zinc-200";

  function claim(slotId: string) {
    setErr(null);
    startTransition(async () => {
      const r = await claimContributionSlot(slotId, teamSlug);
      if (!r.ok) {
        if (r.error === "sign_in") setErr("Sign in again to save.");
        else if (r.error === "taken") setErr("Someone else just claimed that.");
        else if (r.error === "forbidden") setErr("You can’t sign up for this.");
        else setErr("Could not save.");
        router.refresh();
        return;
      }
      router.refresh();
    });
  }

  function release(slotId: string) {
    setErr(null);
    startTransition(async () => {
      const r = await releaseContributionSlot(slotId, teamSlug);
      if (!r.ok) {
        setErr(r.error === "sign_in" ? "Sign in again to save." : "Could not release.");
        router.refresh();
        return;
      }
      router.refresh();
    });
  }

  const btn =
    "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50";
  const claimIdle = isDash
    ? "border-zinc-500 bg-navy-900/40 text-zinc-100 hover:border-carolina/50"
    : "border-zinc-300 bg-white text-zinc-800 hover:border-zinc-500";
  const releaseCls = isDash
    ? "border-zinc-500 text-zinc-200 hover:border-red-400/60 hover:text-red-300"
    : "border-zinc-300 text-zinc-700 hover:border-red-400 hover:text-red-800";

  return (
    <div className={`mt-3 border-t pt-3 ${borderCls}`}>
      <p className={`text-xs font-medium uppercase tracking-wide ${metaCls}`}>Bring list</p>
      {err ? (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {err}
        </p>
      ) : null}
      <ul className="mt-2 space-y-2">
        {slots.map((s) => {
          const slotClaim = claimBySlotId[s.id];
          const mine = slotClaim && slotClaim.claimedBy === currentUserId;
          return (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2">
              <span className={`min-w-0 flex-1 text-sm ${labelCls}`}>{s.label}</span>
              <span className={`text-xs ${metaCls}`}>
                {slotClaim ? (
                  <>
                    <span
                      className={
                        isDash ? "font-medium text-emerald-400/95" : "font-medium text-emerald-700/90"
                      }
                    >
                      {slotClaim.displayName}
                    </span>
                    {isDash ? <span className="text-zinc-500"> brings this</span> : " brings this"}
                  </>
                ) : (
                  "Open"
                )}
              </span>
              {canInteract ? (
                <div className="flex shrink-0 gap-1.5">
                  {!slotClaim ? (
                    <button
                      type="button"
                      disabled={pending}
                      className={`${btn} ${claimIdle}`}
                      onClick={() => claim(s.id)}
                    >
                      I’ll bring it
                    </button>
                  ) : mine ? (
                    <button
                      type="button"
                      disabled={pending}
                      className={`${btn} ${releaseCls}`}
                      onClick={() => release(s.id)}
                    >
                      Release
                    </button>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
