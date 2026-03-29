import { requestGuardianLink } from "@/app/account/actions";
import { guardianStatusLabel } from "@/lib/guardian-status-label";

type GuardianRow = { id: string; status: string; player_id: string };
type PlayerRow = { id: string; first_name: string; last_name: string };

export function AccountGuardianLinkSection({
  returnStepLink,
  links,
  players,
  prefillInvite,
  defaultTeamSlug,
}: {
  returnStepLink: boolean;
  links: GuardianRow[];
  players: PlayerRow[];
  prefillInvite: string;
  defaultTeamSlug: string;
}) {
  const pmap = new Map(players.map((p) => [p.id, p]));

  return (
    <section className="max-w-md space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm">
      <h2 className="font-semibold">Link to a player</h2>
      <p className="text-sm text-zinc-800">
        Enter the invite code from your coach to request guardian access. If your coach shared a team link, open it so
        the team field is filled in. You can add this later from your full account page if you do not have it yet.
      </p>
      <form action={requestGuardianLink} className="flex flex-col gap-2">
        {returnStepLink ? <input type="hidden" name="return_step" value="link" /> : null}
        {defaultTeamSlug ? <input type="hidden" name="team_slug" value={defaultTeamSlug} /> : null}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
          <input
            name="invite_code"
            defaultValue={prefillInvite}
            className="min-h-10 w-full flex-1 rounded border border-zinc-300 px-3 py-2 text-sm sm:min-h-0"
            placeholder="Invite code"
          />
          <button type="submit" className="btn-primary min-h-10 w-full shrink-0 sm:w-auto">
            Request
          </button>
        </div>
        {!defaultTeamSlug ? (
          <label className="block text-xs text-zinc-600">
            Team slug (only if asked — e.g. from the team URL{" "}
            <span className="font-mono text-zinc-800">/t/your-team/…</span>)
            <input
              name="team_slug"
              className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
              placeholder="your-team"
            />
          </label>
        ) : null}
      </form>
      <ul className="text-sm text-zinc-700">
        {links.map((l) => {
          const pl = pmap.get(l.player_id);
          return (
            <li key={l.id}>
              {pl?.first_name} {pl?.last_name} — {guardianStatusLabel(l.status)}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
