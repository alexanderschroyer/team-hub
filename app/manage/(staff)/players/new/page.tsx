import { createPlayer } from "../actions";

export default async function NewPlayerPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div>
        <h1 className="text-2xl font-bold">New player</h1>
        <p className="mt-1 text-sm text-zinc-400">Fill in the form, then tap Save player at the bottom.</p>
      </div>
      {sp.err ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{sp.err}</p>
      ) : null}
      <form
        action={createPlayer}
        suppressHydrationWarning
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
          <label className="text-sm font-medium">Photo (optional)</label>
          <input name="photo" type="file" accept="image/*" className="mt-1 block w-full text-sm" />
        </div>
        <div className="border-t border-zinc-200 pt-4 pb-1">
          <button type="submit" className="btn-primary w-full py-3 text-base font-semibold">
            Save player
          </button>
        </div>
      </form>
    </div>
  );
}
