import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { storagePublicUrl } from "@/lib/public-urls";
import { ManageEditPlayerForm } from "@/components/manage/ManageEditPlayerForm";
import { getTeamBySlugPublic } from "@/lib/team-server";

export default async function EditPlayerPage({
  params,
  searchParams,
}: {
  params: Promise<{ teamSlug: string; id: string }>;
  searchParams: Promise<{ err?: string }>;
}) {
  const { teamSlug, id } = await params;
  const sp = await searchParams;
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) notFound();

  const supabase = await createClient();
  const { data: p } = await supabase.from("players").select("*").eq("id", id).eq("team_id", team.id).single();
  if (!p) notFound();

  const currentPhotoUrl = p.photo_path ? storagePublicUrl("player-photos", p.photo_path) : null;

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-bold">
        Edit {p.first_name} {p.last_name}
      </h1>
      {sp.err ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{sp.err}</p>
      ) : null}
      <ManageEditPlayerForm
        teamSlug={teamSlug}
        player={{
          id: p.id,
          first_name: p.first_name,
          last_name: p.last_name,
          jersey_number: p.jersey_number,
          bats: p.bats,
          throws_hand: p.throws_hand,
          positions: p.positions ?? [],
          bio: p.bio,
          sort_order: p.sort_order,
          is_archived: p.is_archived,
          invite_code: p.invite_code,
          currentPhotoUrl,
          roster_photo_consent: p.roster_photo_consent ?? "unset",
        }}
      />
    </div>
  );
}
