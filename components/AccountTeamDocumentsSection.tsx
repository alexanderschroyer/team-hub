import { createClient } from "@/lib/supabase/server";
import { getTeamSlugFromHeaders } from "@/lib/headers-team-slug";
import { getTeamBySlugPublic } from "@/lib/team-server";

export async function AccountTeamDocumentsSection() {
  const slug = await getTeamSlugFromHeaders();
  const team = await getTeamBySlugPublic(slug);
  if (!team) return null;

  const supabase = await createClient();
  const { data: participant } = await supabase.rpc("is_team_participant", { p_team_id: team.id });
  if (!participant) return null;

  const { data: docs } = await supabase
    .from("team_documents")
    .select("id, title, storage_path, created_at")
    .eq("team_id", team.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  const rows = docs ?? [];
  if (rows.length === 0) return null;

  const links: { id: string; title: string; href: string }[] = [];
  for (const d of rows) {
    const { data, error } = await supabase.storage.from("team-documents").createSignedUrl(d.storage_path, 3600);
    if (!error && data?.signedUrl) links.push({ id: d.id, title: d.title, href: data.signedUrl });
  }

  if (links.length === 0) return null;

  return (
    <section className="max-w-md space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm">
      <h2 className="font-semibold">Team documents</h2>
      <p className="text-sm text-zinc-800">Waivers, handbooks, and files from your coaches (links expire in about an hour).</p>
      <ul className="list-inside list-disc space-y-1 text-sm">
        {links.map((l) => (
          <li key={l.id}>
            <a href={l.href} className="text-carolina underline" target="_blank" rel="noopener noreferrer">
              {l.title}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
