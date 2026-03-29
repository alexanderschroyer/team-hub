import { SignupForm } from "@/components/SignupForm";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const team = typeof sp.team === "string" ? sp.team : "";
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Sign up</h1>
      <p className="max-w-md text-sm text-zinc-300">
        Create an account for parents and guardians. After you sign in, you can enter the invite code from your coach to
        link to a player (optional on this form). Schedule alerts and notifications can be set up anytime on your
        account page.
      </p>
      <SignupForm defaultTeamSlug={team} />
    </div>
  );
}
