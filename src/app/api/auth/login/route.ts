import {
  authenticateUserAccount,
  createAuthSessionForUser,
  setAuthCookie,
} from "@/game-engine/auth-service";
import {
  claimGuestSessionForUser,
  listUserSaveSlots,
  saveSessionToCloudSlot,
} from "@/game-engine/save-service";
import {
  getLeaderboardEntries,
  getOrInitLatestSession,
} from "@/game-engine/session-service";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      username,
      password,
      guestSessionId,
      saveCurrentGuestToAccount = false,
    } = body;

    const auth = await authenticateUserAccount({ username, password });
    if (!auth.ok) {
      return Response.json(
        { ok: false, messageTh: auth.messageTh },
        { status: auth.status }
      );
    }

    const { rawToken, expiresAt } = await createAuthSessionForUser(
      auth.user.id
    );
    await setAuthCookie(rawToken, expiresAt, req);

    let session = null;
    if (
      saveCurrentGuestToAccount &&
      typeof guestSessionId === "string" &&
      guestSessionId
    ) {
      const claimed = await claimGuestSessionForUser({
        guestSessionId,
        userId: auth.user.id,
        displayName: auth.user.displayName,
      });
      if (claimed) {
        session = claimed;
        await saveSessionToCloudSlot({
          userId: auth.user.id,
          sessionId: claimed.id,
          slotLabel: `บันทึกก่อนเข้าสู่ระบบ (Day ${claimed.currentDay})`,
        }).catch(() => {});
      }
    }

    if (!session) {
      session = await getOrInitLatestSession(null, {
        userId: auth.user.id,
        defaultPlayerName: auth.user.displayName,
      });
    }

    const saves = await listUserSaveSlots(auth.user.id);
    const leaderboard = await getLeaderboardEntries();

    return Response.json({
      ok: true,
      messageTh: `ยินดีต้อนรับกลับ @${auth.user.displayName}! โหลดพอร์ต Day ${session.currentDay}/50 เรียบร้อย`,
      user: auth.user,
      session,
      saves,
      leaderboard,
    });
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return Response.json(
      { ok: false, messageTh: "เกิดข้อผิดพลาดระหว่างเข้าสู่ระบบ" },
      { status: 500 }
    );
  }
}
