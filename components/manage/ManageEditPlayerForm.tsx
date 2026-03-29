"use client";

import type { FormEvent } from "react";
import { useRef, useState } from "react";
import { updatePlayer } from "@/app/t/[teamSlug]/manage/(staff)/players/actions";

export type ManageEditPlayerFormInitial = {
  id: string;
  first_name: string;
  last_name: string;
  jersey_number: string | null;
  bats: string;
  throws_hand: string;
  positions: string[];
  bio: string;
  sort_order: number;
  is_archived: boolean;
  invite_code: string | null;
  currentPhotoUrl: string | null;
  roster_photo_consent: string;
};

export function ManageEditPlayerForm({
  teamSlug,
  player,
}: {
  teamSlug: string;
  player: ManageEditPlayerFormInitial;
}) {
  const submitLock = useRef(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitLock.current) return;
    submitLock.current = true;
    setBusy(true);
    try {
      await updatePlayer(teamSlug, new FormData(e.currentTarget));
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
      <input type="hidden" name="player_id" value={player.id} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-sm font-medium">First name</label>
          <input
            name="first_name"
            required
            defaultValue={player.first_name}
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Last name</label>
          <input
            name="last_name"
            required
            defaultValue={player.last_name}
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>
      </div>
      <div>
        <label className="text-sm font-medium">Jersey #</label>
        <input
          name="jersey_number"
          defaultValue={player.jersey_number ?? ""}
          className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-sm font-medium">Bats</label>
          <select name="bats" defaultValue={player.bats} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm">
            <option value="L">L</option>
            <option value="R">R</option>
            <option value="S">S</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Throws</label>
          <select
            name="throws_hand"
            defaultValue={player.throws_hand}
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          >
            <option value="L">L</option>
            <option value="R">R</option>
          </select>
        </div>
      </div>
      <div>
        <label className="text-sm font-medium">Positions (comma-separated)</label>
        <input
          name="positions"
          defaultValue={(player.positions ?? []).join(", ")}
          className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="text-sm font-medium">Bio</label>
        <textarea name="bio" rows={3} defaultValue={player.bio} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label className="text-sm font-medium">Sort order</label>
        <input
          name="sort_order"
          type="number"
          defaultValue={player.sort_order}
          className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_archived" defaultChecked={player.is_archived} />
        Archived
      </label>
      <div>
        <label className="text-sm font-medium">Roster jersey photo consent</label>
        <select
          name="roster_photo_consent"
          defaultValue={player.roster_photo_consent}
          className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
        >
          <option value="unset">Unset</option>
          <option value="opt_in">Opt in</option>
          <option value="opt_out">Opt out</option>
        </select>
      </div>
      {player.currentPhotoUrl ? (
        <div>
          <p className="text-sm font-medium">Current photo</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- public Supabase URL */}
          <img
            src={player.currentPhotoUrl}
            alt={`${player.first_name} ${player.last_name}`}
            className="mt-1 h-32 w-32 rounded-lg border border-zinc-200 object-cover"
          />
        </div>
      ) : null}
      <div>
        <label className="text-sm font-medium">New photo</label>
        <input name="photo" type="file" accept="image/*" className="file-input-manage mt-1 block w-full" />
      </div>
      <p className="font-mono text-xs text-zinc-700">Invite code: {player.invite_code}</p>
      <button type="submit" className="btn-primary" disabled={busy}>
        {busy ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
