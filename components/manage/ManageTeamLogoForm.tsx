"use client";

import type { FormEvent } from "react";
import { updateTeamLogo } from "@/app/t/[teamSlug]/manage/(staff)/settings/actions";

export function ManageTeamLogoForm({ teamSlug }: { teamSlug: string }) {
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await updateTeamLogo(teamSlug, new FormData(e.currentTarget));
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm"
    >
      <div>
        <label className="text-sm font-medium">Team logo</label>
        <input name="logo" type="file" accept="image/*" className="file-input-manage mt-1 block w-full" />
      </div>
      <button type="submit" className="btn-primary">
        Upload logo
      </button>
    </form>
  );
}
