import {
  getCurrentAuthUser,
  setGuestSessionCookie,
} from "@/game-engine/auth-service";
import { listUserSaveSlots } from "@/game-engine/save-service";
import {
  getLeaderboardEntries,
  processSessionOrder,
} from "@/game-engine/session-service";
import { TradeOrderPayload } from "@/trade-system/types";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const order = (await req.json()) as TradeOrderPayload;
    const user = await getCurrentAuthUser();
    const result = await processSessionOrder(id, order, user?.id ?? null);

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
    console.error("POST /api/session/[id]/trade error:", err);
    return Response.json(
      { ok: false, messageTh: "เกิดข้อผิดพลาดในการส่งคำสั่งซื้อขาย" },
      { status: 500 }
    );
  }
}
