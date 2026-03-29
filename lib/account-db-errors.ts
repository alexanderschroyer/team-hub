/** Turn Supabase/PostgREST errors into actionable copy for the account page. */
export function friendlyAccountDbError(message: string): string {
  if (message === "invalid_email") {
    return "Enter a valid email address for schedule alerts.";
  }
  if (message === "missing_alert_email") {
    return "Enter the email address where you want schedule alerts, or choose sign-in email.";
  }
  if (message.toLowerCase().includes("row-level security")) {
    return (
      "Saving failed because the database is missing a policy that lets you create your profile row. In Supabase SQL Editor, run supabase/migrations/00002_profiles_insert_own.sql from this repo, then try again."
    );
  }
  if (
    message.includes("schema cache") ||
    message.includes("Could not find the relation") ||
    message.toLowerCase().includes("does not exist")
  ) {
    return (
      "The database schema has not been applied to this Supabase project. In the Supabase dashboard, open SQL Editor and run supabase/migrations/00001_initial.sql, then 00002_profiles_insert_own.sql (see SETUP.md). After that, reload and try again."
    );
  }
  return message;
}
