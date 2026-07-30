import { cookies } from "next/headers";
import CalorieTrackerApp from "@/components/CalorieTrackerApp";
import { getLogEntriesForDate } from "@/lib/db";
import { getLocalDateString } from "@/lib/date";
import { GOALS_COOKIE, parseGoalsCookie } from "@/lib/goals";

// Always read fresh from SQLite — "today" changes daily and log entries
// change on every add/remove, so this page must never be statically cached.
export const dynamic = "force-dynamic";

export default async function Home() {
  const today = getLocalDateString();
  const initialEntries = getLogEntriesForDate(today);
  // Read on the server so the gauge renders against the real goal on first
  // paint, rather than animating away from a placeholder.
  const goals = parseGoalsCookie((await cookies()).get(GOALS_COOKIE)?.value);

  return (
    <CalorieTrackerApp
      initialEntries={initialEntries}
      initialGoals={goals}
      today={today}
    />
  );
}
