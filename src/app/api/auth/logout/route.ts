import {
  getGuestSessionIdFromCookie,
  revokeCurrentAuthSession,
  setGuestSessionCookie,
} from "@/game-engine/auth-service";
import {
  getLeaderboardEntries,
  getOrInitLatestSession,
} from "@/game-engine/session-service";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    await revokeCurrentAuthSession();
    const guestSid = await getGuestSessionIdFromCookie();
    const session = await getOrInitLatestSession(guestSid, { userId: null });
    await setGuestSessionCookie(session.id, req);
    const leaderboard = await getLeaderboardEntries();

    return Response.json({
      ok: true,
      messageTh:
        "ออกจากระบบเรียบร้อยแล้ว (ข้อมูลเซฟของคุณยังปลอดภัยอยู่ในบัญชี Cloud เสมอ)",
      user: null,
      saves: [],
      session,
      leaderboard,
    });
  } catch (err) {
    console.error("POST /api/auth/logout error:", err);
    return Response.json(
      { ok: false, messageTh: "ไม่สามารถออกจากระบบได้" },
      { status: 500 }
    );
  }
}
