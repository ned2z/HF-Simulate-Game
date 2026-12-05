import {
  getCurrentAuthUser,
  setGuestSessionCookie,
} from "@/game-engine/auth-service";
import { listUserSaveSlots } from "@/game-engine/save-service";
import {
  advanceSessionPhaseOrAction,
  getLeaderboardEntries,
} from "@/game-engine/session-service";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const user = await getCurrentAuthUser();
    const result = await advanceSessionPhaseOrAction(
      id,
      body,
      user?.id ?? null
    );

    if (!result.ok) {
      return Response.json(
        { ok: false, messageTh: result.messageTh },
        { status: result.status ?? 400 }
      );
    }

    if (!user && result.session) {
      await setGuestSessionCookie(result.session.id, req);
    }

    const saves = user ? await listUserSaveSlots(user.id) : undefined;
    const leaderboard = await getLeaderboardEntries();
    return Response.json({
      ok: true,
      messageTh: result.messageTh,
      session: result.session,
      saves,
      leaderboard,
    });
  } catch (err) {
    console.error("POST /api/session/[id]/phase error:", err);
    return Response.json(
      { ok: false, messageTh: "เกิดข้อผิดพลาดในการดำเนินช่วงเวลา" },
      { status: 500 }
    );
  }
}
