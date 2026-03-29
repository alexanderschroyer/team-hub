"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { tryConsumePendingGuardianInviteFromStorage } from "@/lib/consume-pending-guardian-invite-client";

/** Applies invite code saved during signup when email confirmation completes (session without LoginForm). */
export function AccountPendingInviteSync() {
  const router = useRouter();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    void (async () => {
      const next = await tryConsumePendingGuardianInviteFromStorage();
      if (next) router.replace(next);
    })();
  }, [router]);

  return null;
}
