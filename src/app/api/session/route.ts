import {
  getCurrentAuthUser,
  getGuestSessionIdFromCookie,
  setGuestSessionCookie,
} from "@/game-engine/auth-service";
import { listUserSaveSlots } from "@/game-engine/save-service";
import {
  createNewGameSession,
  getLeaderboardEntries,
  getOrInitLatestSession,
} from "@/game-engine/session-service";
import { TOTAL_NEWS_EVENT_COUNT } from "@/trade-system/news-catalog";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const querySessionId = searchParams.get("sessionId");
    const user = await getCurrentAuthUser();
    const guestSid = user ? null : await getGuestSessionIdFromCookie();

    const session = await getOrInitLatestSession(querySessionId || guestSid, {
      userId: user?.id ?? null,
      defaultPlayerName: user?.displayName,
    });

    if (!user) {
      await setGuestSessionCookie(session.id, req);
    }

    const saves = user ? await listUserSaveSlots(user.id) : [];
    const leaderboard = await getLeaderboardEntries();

    return Response.json({
      ok: true,
      totalNewsEventsInCatalog: TOTAL_NEWS_EVENT_COUNT,
      user,
      saves,
      session,
      leaderboard,
    });
  } catch (err) {
    console.error("GET /api/session error:", err);
    return Response.json(
      { ok: false, error: "ไม่สามารถโหลดข้อมูลเซสชันจากฐานข้อมูลได้" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const user = await getCurrentAuthUser();

    const session = await createNewGameSession({
      userId: user?.id ?? null,
      playerName: body.playerName || user?.displayName,
      fundName: body.fundName,
      starterPreset: body.starterPreset,
      playMode: body.playMode,
    });

    if (!user) {
      await setGuestSessionCookie(session.id, req);
    }

    const saves = user ? await listUserSaveSlots(user.id) : [];
    const leaderboard = await getLeaderboardEntries();

    return Response.json({
      ok: true,
      messageTh:
        body.starterPreset === "GOLD_1000_DEMO"
          ? "เริ่มแคมเปญใหม่พร้อมพอร์ตตัวอย่างถือครอง GOLD $1,000 USD สำเร็จ!"
          : "เริ่มแคมเปญบริหารกองทุน 50 วันรอบใหม่สำเร็จ!",
      user,
      saves,
      session,
      leaderboard,
    });
  } catch (err) {
    console.error("POST /api/session error:", err);
    return Response.json(
      { ok: false, error: "ไม่สามารถสร้างเซสชันใหม่ได้" },
      { status: 500 }
    );
  }
}
