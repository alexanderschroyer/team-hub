import type { TeamCoach } from "@/lib/team-coaches";
import { coachRoleLabel, formatUsPhone, telHref } from "@/lib/team-coaches";

type Props = { coach: TeamCoach };

export function CoachContactCard({ coach }: Props) {
  const email = coach.email?.trim();
  const phoneDigits = coach.phoneDigits?.trim();

  return (
    <li className="rounded-xl surface-light border border-zinc-300 bg-white p-4 text-zinc-900 shadow-sm">
      <p className="font-semibold">{coach.name}</p>
      <p className="text-sm text-zinc-700">{coachRoleLabel(coach.role)}</p>
      <dl className="mt-3 space-y-1 text-sm">
        <div className="flex flex-wrap gap-x-2 gap-y-0.5">
          <dt className="text-zinc-600">Email</dt>
          <dd className="min-w-0">
            {email ? (
              <a href={`mailto:${email}`} className="text-carolina hover:underline break-all">
                {email}
              </a>
            ) : (
              <span className="text-zinc-400">—</span>
            )}
          </dd>
        </div>
        <div className="flex flex-wrap gap-x-2 gap-y-0.5">
          <dt className="text-zinc-600">Phone</dt>
          <dd>
            {phoneDigits ? (
              <a href={telHref(phoneDigits)} className="text-carolina hover:underline">
                {formatUsPhone(phoneDigits)}
              </a>
            ) : (
              <span className="text-zinc-400">—</span>
            )}
          </dd>
        </div>
      </dl>
    </li>
  );
}
