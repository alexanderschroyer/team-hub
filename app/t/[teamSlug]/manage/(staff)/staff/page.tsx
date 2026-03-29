import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOwner } from "@/lib/auth";
import { setProfileRole } from "./actions";

export default async function ManageStaffPage({
  params,
  searchParams,
}: {
  params: Promise<{ teamSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { teamSlug } = await params;
  const tb = `/t/${teamSlug}`;
  const profile = await requireOwner();
  if (!profile) redirect(`${tb}/manage/administration`);

  const sp = await searchParams;
  const err = typeof sp.err === "string" ? sp.err : null;
  const saved = sp.saved === "1";

  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("profiles")
    .select("id, display_name, role")
    .order("display_name", { ascending: true, nullsFirst: false });

  const assignable = (rows ?? []).filter((r) => r.role !== "owner");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Staff & roles</h1>
        <p className="mt-1 text-sm text-zinc-300">
          Promote signed-up users to <strong>staff</strong> or back to <strong>parent</strong>. They must create an
          account once so they appear in the list below. Only owners can change roles; staff and owners can still approve
          guardians under{" "}
          <Link href={`${tb}/manage/guardians`} className="text-carolina underline">
            Guardians
          </Link>
          .
        </p>
      </div>

      {saved && <p className="text-sm text-emerald-700">Role updated.</p>}
      {err && <p className="text-sm text-red-600">{err}</p>}

      <section className="max-w-lg space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm">
        <h2 className="font-semibold">Assign staff or parent</h2>
        <p className="text-sm text-zinc-600">Choose a user, then pick their new role.</p>
        <form action={setProfileRole.bind(null, teamSlug)} className="space-y-3">
          <div>
            <label className="text-sm font-medium text-zinc-700" htmlFor="staff-user-select">
              User
            </label>
            <select
              id="staff-user-select"
              name="user_id"
              required
              className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
              defaultValue=""
            >
              <option value="" disabled>
                Select user
              </option>
              {assignable.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.display_name?.trim() || "—"} ({r.role})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-zinc-700">Role</label>
            <select name="role" className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm">
              <option value="staff">Staff</option>
              <option value="parent">Parent</option>
            </select>
          </div>
          <button type="submit" className="btn-primary">
            Apply
          </button>
        </form>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Profiles</h2>
        <ul className="divide-y divide-zinc-300 rounded-xl surface-light border border-zinc-300 bg-white text-sm text-zinc-900 shadow-sm">
          {(rows ?? []).map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
              <span>
                {r.display_name ?? "—"} <span className="text-zinc-700">({r.role})</span>
              </span>
            </li>
          ))}
        </ul>
        {!rows?.length && <p className="text-zinc-400">No profiles yet.</p>}
      </section>
    </div>
  );
}
