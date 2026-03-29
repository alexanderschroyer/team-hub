import { notFound } from "next/navigation";
import { getTeamBySlugPublic } from "@/lib/team-server";

export default async function TeamSlugLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ teamSlug: string }>;
}) {
  const { teamSlug } = await params;
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) notFound();
  return children;
}
