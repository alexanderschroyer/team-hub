import type { Metadata } from "next";
import { CoachContactCard } from "@/components/CoachContactCard";
import { TEAM_COACHES } from "@/lib/team-coaches";

export const metadata: Metadata = {
  title: "Contact — S Ball",
  description: "Coaching staff contact information",
};

export default function ContactPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Contact</h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-300">
          Questions about the roster, schedule, or this site? Reach out to a coach below.
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TEAM_COACHES.map((coach) => (
          <CoachContactCard key={coach.name} coach={coach} />
        ))}
      </ul>
    </div>
  );
}
