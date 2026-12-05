import { getCurrentAuthUser } from "@/game-engine/auth-service";
import {
  deleteCloudSlotForUser,
  listUserSaveSlots,
  loadCloudSlotForUser,
} from "@/game-engine/save-service";
import { getLeaderboardEntries } from "@/game-engine/session-service";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slotId: string }> }
) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return Response.json(
        { ok: false, messageTh: "กรุณาเข้าสู่ระบบก่อนโหลดเซฟ" },
        { status: 401 }
      );
    }

    const { slotId } = await context.params;
    const body = await req.json().catch(() => ({}));

    const loaded = await loadCloudSlotForUser({
      userId: user.id,
      slotId,
      activeSessionId:
        typeof body.activeSessionId === "string" ? body.activeSessionId : null,
    });

    if (!loaded.ok) {
      return Response.json(
        { ok: false, messageTh: loaded.messageTh },
        { status: loaded.status }
      );
    }

    const saves = await listUserSaveSlots(user.id);
    const leaderboard = await getLeaderboardEntries();

    return Response.json({
      ok: true,
      messageTh: loaded.messageTh,
      session: loaded.session,
      saves,
      leaderboard,
    });
  } catch (err) {
    console.error("POST /api/saves/[slotId] error:", err);
    return Response.json(
      { ok: false, messageTh: "ไม่สามารถโหลดช่องเซฟนี้ได้" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ slotId: string }> }
) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return Response.json(
        { ok: false, messageTh: "กรุณาเข้าสู่ระบบก่อนลบเซฟ" },
        { status: 401 }
      );
    }

    const { slotId } = await context.params;
    const removed = await deleteCloudSlotForUser({
      userId: user.id,
      slotId,
    });

    if (!removed.ok) {
      return Response.json(
        { ok: false, messageTh: removed.messageTh },
        { status: removed.status }
      );
    }

    const saves = await listUserSaveSlots(user.id);
    return Response.json({
      ok: true,
      messageTh: removed.messageTh,
      saves,
    });
  } catch (err) {
    console.error("DELETE /api/saves/[slotId] error:", err);
    return Response.json(
      { ok: false, messageTh: "ไม่สามารถลบช่องเซฟได้" },
      { status: 500 }
    );
  }
}
