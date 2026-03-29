import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ProfileRole = "parent" | "staff" | "owner";

export type Profile = {
  id: string;
  display_name: string | null;
  role: ProfileRole;
  phone_e164: string | null;
  notify_email: boolean;
  notify_sms: boolean;
  notify_push: boolean;
  sms_opt_in_at: string | null;
};

export function isStaffRole(role: ProfileRole | null | undefined): boolean {
  return role === "staff" || role === "owner";
}

export async function getSessionUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getProfile(): Promise<Profile | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, role, phone_e164, notify_email, notify_sms, notify_push, sms_opt_in_at")
    .eq("id", user.id)
    .maybeSingle();
  return data as Profile | null;
}

/** Any signed-in user with a profile. Redirects to login if unauthenticated or profile missing. */
export async function requireSignedIn(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  return profile;
}

export async function requireStaff() {
  const profile = await getProfile();
  if (!profile || !isStaffRole(profile.role)) {
    return null;
  }
  return profile;
}

export async function requireOwner() {
  const profile = await getProfile();
  if (!profile || profile.role !== "owner") {
    return null;
  }
  return profile;
}
