import Link from "next/link";
import { agentDebugLog } from "@/lib/agent-debug-log.server";
import { InviteCodeField } from "@/components/InviteCodeField";
import { storagePublicUrl } from "@/lib/public-urls";

const linkFocus =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carolina focus-visible:ring-offset-2 focus-visible:ring-offset-white";

type Props = {
  teamBasePath: string;
  teamSlug: string;
  id: string;
  firstName: string;
  lastName: string;
  jerseyNumber: string | null;
  inviteCode: string | null;
  isArchived: boolean;
  photoPath: string | null;
};

export function ManagePlayerListRow({
  teamBasePath,
  teamSlug,
  id,
  firstName,
  lastName,
  jerseyNumber,
  inviteCode,
  isArchived,
  photoPath,
}: Props) {
  const href = `${teamBasePath}/manage/players/${id}`;
  const img = photoPath ? storagePublicUrl("player-photos", photoPath) : null;
  // #region agent log
  if (photoPath && !img) {
    agentDebugLog({
      location: "ManagePlayerListRow.tsx:render",
      message: "photoPath without public URL",
      hypothesisId: "H3",
      runId: "repro",
      data: { hasEnvBase: !!process.env.NEXT_PUBLIC_SUPABASE_URL, pathLen: photoPath.length },
    });
  }
  // #endregion
  const label = `${firstName} ${lastName}`;

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Link
          href={href}
          className={`shrink-0 rounded-lg ${linkFocus}`}
          aria-label={`Edit ${label}`}
        >
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={img}
              alt=""
              className="h-14 w-14 rounded-lg object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
              —
            </div>
          )}
        </Link>
        <div className="min-w-0">
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <Link href={href} className={`font-medium text-carolina underline-offset-2 hover:underline ${linkFocus}`}>
              {firstName} {lastName}
            </Link>
            {jerseyNumber ? <span className="text-zinc-700">#{jerseyNumber}</span> : null}
            {isArchived ? <span className="text-xs text-carolina-dark">archived</span> : null}
          </p>
          <Link
            href={href}
            className={`mt-0.5 inline-block text-sm text-carolina underline-offset-2 hover:underline ${linkFocus}`}
          >
            Edit
          </Link>
        </div>
      </div>
      <div className="flex flex-col items-end gap-0.5 text-right">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Invite code</span>
        <InviteCodeField code={inviteCode} teamSlug={teamSlug} />
      </div>
    </li>
  );
}
