import { getCurrentAuthUser } from "@/game-engine/auth-service";
import { listUserSaveSlots } from "@/game-engine/save-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return Response.json({ ok: true, user: null, saves: [] });
    }
    const saves = await listUserSaveSlots(user.id);
    return Response.json({ ok: true, user, saves });
  } catch (err) {
    console.error("GET /api/auth/me error:", err);
    return Response.json(
      { ok: false, messageTh: "ไม่สามารถตรวจสอบสถานะบัญชีได้" },
      { status: 500 }
    );
  }
}
