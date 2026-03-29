"use client";

import type { FormEvent } from "react";
import { useRef, useState } from "react";
import { createPlayer } from "@/app/t/[teamSlug]/manage/(staff)/players/actions";

export function ManageNewPlayerForm({ teamSlug }: { teamSlug: string }) {
  const submitLock = useRef(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitLock.current) return;
    submitLock.current = true;
    setBusy(true);
    try {
      await createPlayer(teamSlug, new FormData(e.currentTarget));
    } finally {
      submitLock.current = false;
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm"
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-sm font-medium">First name</label>
          <input name="first_name" required className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium">Last name</label>
          <input name="last_name" required className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label className="text-sm font-medium">Jersey #</label>
        <input name="jersey_number" className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-sm font-medium">Bats</label>
          <select name="bats" className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm">
            <option value="R">R</option>
            <option value="L">L</option>
            <option value="S">S</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Throws</label>
          <select name="throws_hand" className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm">
            <option value="R">R</option>
            <option value="L">L</option>
          </select>
        </div>
      </div>
      <div>
        <label className="text-sm font-medium">Positions (comma-separated)</label>
        <input name="positions" placeholder="P, 1B, OF" className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label className="text-sm font-medium">Bio</label>
        <textarea name="bio" rows={3} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label className="text-sm font-medium">Sort order</label>
        <input name="sort_order" type="number" defaultValue={0} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label className="text-sm font-medium">Roster jersey photo consent</label>
        <select
          name="roster_photo_consent"
          defaultValue="opt_in"
          className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
        >
          <option value="unset">Unset</option>
          <option value="opt_in">Opt in</option>
          <option value="opt_out">Opt out</option>
        </select>
      </div>
      <div>
        <label className="text-sm font-medium">Photo (optional)</label>
        <input name="photo" type="file" accept="image/*" className="file-input-manage mt-1 block w-full" />
      </div>
      <div className="border-t border-zinc-200 pt-4 pb-1">
        <button type="submit" className="btn-primary w-full py-3 text-base font-semibold" disabled={busy}>
          {busy ? "Saving…" : "Save player"}
        </button>
      </div>
    </form>
  );
}
