type Props = {
  seasons: string[];
  season: string;
  from: string;
  to: string;
  /** Submit GET to this path (defaults to current URL). */
  action?: string;
};

export function StatsFilters({ seasons, season, from, to, action }: Props) {
  return (
    <form
      method="get"
      action={action}
      className="flex flex-wrap items-end gap-3 rounded-xl surface-light border border-zinc-300 bg-white p-4 text-sm text-zinc-900 shadow-sm"
    >
      <div>
        <label className="mb-1 block font-medium text-zinc-700">Season</label>
        <select
          name="season"
          defaultValue={season}
          className="rounded border border-zinc-300 px-3 py-2"
        >
          <option value="">All seasons</option>
          {seasons.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block font-medium text-zinc-700">From</label>
        <input name="from" type="date" defaultValue={from} className="rounded border border-zinc-300 px-3 py-2" />
      </div>
      <div>
        <label className="mb-1 block font-medium text-zinc-700">To</label>
        <input name="to" type="date" defaultValue={to} className="rounded border border-zinc-300 px-3 py-2" />
      </div>
      <button type="submit" className="btn-primary">
        Apply filters
      </button>
    </form>
  );
}
