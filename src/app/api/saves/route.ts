import { getCurrentAuthUser } from "@/game-engine/auth-service";
import {
  importBackupJsonForUser,
  listUserSaveSlots,
  saveSessionToCloudSlot,
} from "@/game-engine/save-service";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return Response.json(
        { ok: false, messageTh: "กรุณาเข้าสู่ระบบเพื่อดูรายการเซฟ" },
        { status: 401 }
      );
    }
    const saves = await listUserSaveSlots(user.id);
    return Response.json({ ok: true, saves });
  } catch (err) {
    console.error("GET /api/saves error:", err);
    return Response.json(
      { ok: false, messageTh: "ไม่สามารถดึงรายการเซฟได้" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return Response.json(
        {
          ok: false,
          messageTh:
            "กรุณาสมัครสมาชิกหรือเข้าสู่ระบบด้วย Username + Password ก่อนบันทึก Cloud Save",
        },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));

    // Optional JSON backup import mode
    if (body.action === "IMPORT_BACKUP") {
      const imp = await importBackupJsonForUser({
        userId: user.id,
        backup: body.backup,
        slotLabel: body.slotLabel,
      });
      if (!imp.ok) {
        return Response.json(
          { ok: false, messageTh: imp.messageTh },
          { status: imp.status }
        );
      }
      const saves = await listUserSaveSlots(user.id);
      return Response.json({
        ok: true,
        messageTh: imp.messageTh,
        session: imp.session,
        saves,
      });
    }

    if (typeof body.sessionId !== "string" || !body.sessionId) {
      return Response.json(
        { ok: false, messageTh: "ไม่พบรหัสเซสชันเกมที่ต้องการบันทึก" },
        { status: 400 }
      );
    }

    const res = await saveSessionToCloudSlot({
      userId: user.id,
      sessionId: body.sessionId,
      slotLabel: body.slotLabel,
      overwriteSlotId: body.overwriteSlotId,
    });

    if (!res.ok) {
      return Response.json(
        { ok: false, messageTh: res.messageTh },
        { status: res.status }
      );
    }

    const saves = await listUserSaveSlots(user.id);
    return Response.json({
      ok: true,
      messageTh: res.messageTh,
      slot: res.slot,
      saves,
    });
  } catch (err) {
    console.error("POST /api/saves error:", err);
    return Response.json(
      { ok: false, messageTh: "เกิดข้อผิดพลาดในการบันทึกเซฟ" },
      { status: 500 }
    );
  }
}
