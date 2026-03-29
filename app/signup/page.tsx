import { SignupForm } from "@/components/SignupForm";

export default function SignupPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Sign up</h1>
      <p className="text-sm text-zinc-300">
        New accounts are parents/guardians by default. The first team owner is set once in Supabase SQL; owners can promote coaches to staff from Manage → Staff.
      </p>
      <SignupForm />
    </div>
  );
}
