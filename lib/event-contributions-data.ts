import type { SupabaseClient } from "@supabase/supabase-js";

export type ContributionSlotRow = {
  id: string;
  event_id: string;
  label: string;
  sort_order: number;
};

export type ContributionClaimDisplay = {
  claimedBy: string;
  displayName: string;
};

export type ContributionsBundle = {
  slotsByEventId: Record<string, ContributionSlotRow[]>;
  claimDisplayBySlotId: Record<string, ContributionClaimDisplay>;
};

export async function fetchContributionsForEventIds(
  supabase: SupabaseClient,
  eventIds: string[],
): Promise<ContributionsBundle> {
  if (eventIds.length === 0) {
    return { slotsByEventId: {}, claimDisplayBySlotId: {} };
  }

  const { data: slots } = await supabase
    .from("event_contribution_slots")
    .select("id, event_id, label, sort_order")
    .in("event_id", eventIds)
    .order("sort_order", { ascending: true });

  const slotList = (slots ?? []) as ContributionSlotRow[];
  if (slotList.length === 0) {
    return { slotsByEventId: {}, claimDisplayBySlotId: {} };
  }

  const slotIds = slotList.map((s) => s.id);
  const { data: claims } = await supabase
    .from("event_contribution_claims")
    .select("slot_id, claimed_by")
    .in("slot_id", slotIds);

  const claimBySlot: Record<string, { claimedBy: string }> = {};
  for (const c of claims ?? []) {
    claimBySlot[c.slot_id] = { claimedBy: c.claimed_by };
  }

  const uids = [...new Set(Object.values(claimBySlot).map((x) => x.claimedBy))];
  const displayByUser: Record<string, string> = {};
  if (uids.length > 0) {
    const { data: profs } = await supabase.from("profiles").select("id, display_name").in("id", uids);
    for (const p of profs ?? []) {
      const dn = p.display_name?.trim();
      displayByUser[p.id] = dn && dn.length > 0 ? dn : "Team member";
    }
  }

  const claimDisplayBySlotId: Record<string, ContributionClaimDisplay> = {};
  for (const slotId of Object.keys(claimBySlot)) {
    const cb = claimBySlot[slotId]!.claimedBy;
    claimDisplayBySlotId[slotId] = {
      claimedBy: cb,
      displayName: displayByUser[cb] ?? "Team member",
    };
  }

  const slotsByEventId: Record<string, ContributionSlotRow[]> = {};
  for (const s of slotList) {
    const arr = slotsByEventId[s.event_id] ?? [];
    arr.push(s);
    slotsByEventId[s.event_id] = arr;
  }

  return { slotsByEventId, claimDisplayBySlotId };
}
