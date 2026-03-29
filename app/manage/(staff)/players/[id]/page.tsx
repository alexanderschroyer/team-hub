import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { updatePlayer } from "../actions";

export default async function EditPlayerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ err?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: p } = await supabase.from("players").select("*").eq("id", id).single();
  if (!p) notFound();

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-bold">
        Edit {p.first_name} {p.last_name}
      </h1>
      {sp.err ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{sp.err}</p>
      ) : null}
      <form
        action={updatePlayer}
        className="space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm"
      >
        <input type="hidden" name="player_id" value={p.id} />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium">First name</label>
            <input
              name="first_name"
              required
              defaultValue={p.first_name}
              className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Last name</label>
            <input
              name="last_name"
              required
              defaultValue={p.last_name}
              className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Jersey #</label>
          <input
            name="jersey_number"
            defaultValue={p.jersey_number ?? ""}
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium">Bats</label>
            <select name="bats" defaultValue={p.bats} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm">
              <option value="L">L</option>
              <option value="R">R</option>
              <option value="S">S</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Throws</label>
            <select
              name="throws_hand"
              defaultValue={p.throws_hand}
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
            defaultValue={(p.positions ?? []).join(", ")}
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Bio</label>
          <textarea name="bio" rows={3} defaultValue={p.bio} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium">Sort order</label>
          <input
            name="sort_order"
            type="number"
            defaultValue={p.sort_order}
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_archived" defaultChecked={p.is_archived} />
          Archived
        </label>
        <div>
          <label className="text-sm font-medium">New photo</label>
          <input name="photo" type="file" accept="image/*" className="mt-1 block w-full text-sm" />
        </div>
        <p className="font-mono text-xs text-zinc-700">Invite code: {p.invite_code}</p>
        <button type="submit" className="btn-primary">
          Save
        </button>
      </form>
    </div>
  );
}
