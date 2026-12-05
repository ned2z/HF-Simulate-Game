import { BloombergWorkstation } from "@/components/terminal/BloombergWorkstation";
import {
  getCurrentAuthUser,
  getGuestSessionIdFromCookie,
} from "@/game-engine/auth-service";
import { listUserSaveSlots } from "@/game-engine/save-service";
import {
  getLeaderboardEntries,
  getOrInitLatestSession,
} from "@/game-engine/session-service";
import { TOTAL_NEWS_EVENT_COUNT } from "@/trade-system/news-catalog";
import React from "react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentAuthUser();
  const guestSid = user ? null : await getGuestSessionIdFromCookie();

  const session = await getOrInitLatestSession(guestSid, {
    userId: user?.id ?? null,
    defaultPlayerName: user?.displayName,
  });
  const saves = user ? await listUserSaveSlots(user.id) : [];
  const leaderboard = await getLeaderboardEntries();

  return (
    <BloombergWorkstation
      initialUser={user}
      initialSaves={saves}
      initialSession={session}
      initialLeaderboard={leaderboard}
      totalCatalogEvents={TOTAL_NEWS_EVENT_COUNT}
    />
  );
}
