import {
  createAuthSessionForUser,
  registerUserAccount,
  setAuthCookie,
} from "@/game-engine/auth-service";
import {
  claimGuestSessionForUser,
  listUserSaveSlots,
} from "@/game-engine/save-service";
import {
  createNewGameSession,
  getLeaderboardEntries,
} from "@/game-engine/session-service";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { username, password, guestSessionId, keepCurrentProgress = true } =
      body;

    const reg = await registerUserAccount({ username, password });
    if (!reg.ok) {
      return Response.json(
        { ok: false, messageTh: reg.messageTh },
        { status: reg.status }
      );
    }

    const { rawToken, expiresAt } = await createAuthSessionForUser(reg.user.id);
    await setAuthCookie(rawToken, expiresAt, req);

    let activeSession = null;
    if (keepCurrentProgress && typeof guestSessionId === "string" && guestSessionId) {
      activeSession = await claimGuestSessionForUser({
        guestSessionId,
        userId: reg.user.id,
        displayName: reg.user.displayName,
      });
    }

    if (!activeSession) {
      activeSession = await createNewGameSession({
        userId: reg.user.id,
        playerName: reg.user.displayName,
      });
    }

    const saves = await listUserSaveSlots(reg.user.id);
    const leaderboard = await getLeaderboardEntries();

    return Response.json({
      ok: true,
      messageTh: `สมัครบัญชี @${reg.user.displayName} และบันทึกความคืบหน้าลง Cloud เรียบร้อยแล้ว!`,
      user: reg.user,
      session: activeSession,
      saves,
      leaderboard,
    });
  } catch (err) {
    console.error("POST /api/auth/register error:", err);
    return Response.json(
      { ok: false, messageTh: "เกิดข้อผิดพลาดระหว่างสมัครสมาชิก" },
      { status: 500 }
    );
  }
}
