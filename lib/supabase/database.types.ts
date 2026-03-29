/**
 * Replace this file with generated types from the Supabase CLI, for example:
 *   npx supabase gen types typescript --project-id <your-project-ref> > lib/supabase/database.types.ts
 * Then pass `Database` into `createClient<Database>(...)`.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
