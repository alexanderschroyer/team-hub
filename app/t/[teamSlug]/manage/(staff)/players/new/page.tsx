import { ManageNewPlayerForm } from "@/components/manage/ManageNewPlayerForm";

export default async function NewPlayerPage({
  params,
  searchParams,
}: {
  params: Promise<{ teamSlug: string }>;
  searchParams: Promise<{ err?: string }>;
}) {
  const { teamSlug } = await params;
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
      <ManageNewPlayerForm teamSlug={teamSlug} />
    </div>
  );
}
