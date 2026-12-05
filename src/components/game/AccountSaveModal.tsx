"use client";

import { AuthenticatedUser } from "@/game-engine/auth-service";
import {
  PortableSaveBackupFile,
  SaveSlotSummary,
} from "@/game-engine/save-service";
import { HydratedSessionPayload } from "@/game-engine/session-service";
import {
  CheckCircle2,
  Cloud,
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  X,
} from "lucide-react";
import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";

interface AccountSaveModalProps {
  isOpen: boolean;
  initialTab?: "LOGIN" | "REGISTER";
  user: AuthenticatedUser | null;
  saves: SaveSlotSummary[];
  session: HydratedSessionPayload;
  onClose: () => void;
  onAuthAndSessionUpdate: (payload: {
    user: AuthenticatedUser | null;
    saves: SaveSlotSummary[];
    session?: HydratedSessionPayload;
    leaderboard?: Array<{
      id: number;
      playerName: string;
      fundName: string;
      finalNavUsd: number;
      totalReturnPct: number;
      maxDrawdownPct: number;
      sharpeRatio: number;
      endingRank: string;
    }>;
    messageTh: string;
  }) => void;
}

function formatThaiTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString("th-TH", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function AccountSaveModal(props: AccountSaveModalProps) {
  if (!props.isOpen) return null;
  return <AccountSaveModalInner {...props} />;
}

function AccountSaveModalInner({
  initialTab = "REGISTER",
  user,
  saves,
  session,
  onClose,
  onAuthAndSessionUpdate,
}: AccountSaveModalProps) {
  const [authTab, setAuthTab] = useState<"LOGIN" | "REGISTER">(initialTab);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [keepGuestProgress, setKeepGuestProgress] = useState(true);
  const [saveGuestOnLogin, setSaveGuestOnLogin] = useState(false);

  const [slotLabel, setSlotLabel] = useState(
    `Day ${session.currentDay} • ${session.phase}`
  );
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (authTab === "REGISTER" && password !== confirmPassword) {
      setErrorMsg("รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }

    setBusy(true);
    try {
      const endpoint =
        authTab === "REGISTER" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        authTab === "REGISTER"
          ? {
              username,
              password,
              guestSessionId: session.id,
              keepCurrentProgress: keepGuestProgress,
            }
          : {
              username,
              password,
              guestSessionId: session.id,
              saveCurrentGuestToAccount: saveGuestOnLogin,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.messageTh || "ไม่สามารถดำเนินการได้");
      } else {
        setPassword("");
        setConfirmPassword("");
        setSuccessMsg(data.messageTh);
        onAuthAndSessionUpdate({
          user: data.user,
          saves: data.saves ?? [],
          session: data.session,
          leaderboard: data.leaderboard,
          messageTh: data.messageTh,
        });
      }
    } catch {
      setErrorMsg("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.ok) {
        onAuthAndSessionUpdate({
          user: null,
          saves: [],
          session: data.session,
          leaderboard: data.leaderboard,
          messageTh: data.messageTh,
        });
        setSuccessMsg(data.messageTh);
      } else {
        setErrorMsg(data.messageTh || "ออกจากระบบไม่สำเร็จ");
      }
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSlot = async (overwriteSlotId?: string) => {
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/saves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          slotLabel: overwriteSlotId ? undefined : slotLabel,
          overwriteSlotId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.messageTh || "บันทึกเซฟไม่สำเร็จ");
      } else {
        setSuccessMsg(data.messageTh);
        onAuthAndSessionUpdate({
          user,
          saves: data.saves ?? saves,
          messageTh: data.messageTh,
        });
      }
    } catch {
      setErrorMsg("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setBusy(false);
    }
  };

  const handleLoadSlot = async (slotId: string) => {
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/saves/${encodeURIComponent(slotId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activeSessionId: session.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.messageTh || "โหลดเซฟไม่สำเร็จ");
      } else {
        onAuthAndSessionUpdate({
          user,
          saves: data.saves ?? saves,
          session: data.session,
          leaderboard: data.leaderboard,
          messageTh: data.messageTh,
        });
        onClose();
      }
    } catch {
      setErrorMsg("ไม่สามารถโหลดเซฟได้");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/saves/${encodeURIComponent(slotId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.messageTh || "ลบช่องเซฟไม่สำเร็จ");
      } else {
        setSuccessMsg(data.messageTh);
        onAuthAndSessionUpdate({
          user,
          saves: data.saves ?? saves,
          messageTh: data.messageTh,
        });
      }
    } catch {
      setErrorMsg("ไม่สามารถลบช่องเซฟได้");
    } finally {
      setBusy(false);
    }
  };

  const handleExportJson = () => {
    const backup: PortableSaveBackupFile = {
      format: "ALPHA9_SAVE_BACKUP",
      schemaVersion: session.schemaVersion ?? 1,
      exportedAt: new Date().toISOString(),
      slotLabel: `Backup Day ${session.currentDay} (${session.phase})`,
      playerName: session.playerName,
      fundName: session.fundName,
      currentDay: session.currentDay,
      phase: session.phase,
      cashUsd: session.cashUsd,
      initialCapital: session.initialCapital,
      highWaterMark: session.highWaterMark,
      maxDrawdownPct: session.maxDrawdownPct,
      marketStateJson: session.market,
      portfolioStateJson: session.portfolio,
      storyStateJson: session.story,
      terminalConfigJson: session.terminalConfig,
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const ownerTag = user ? user.username : "guest";
    a.download = `alpha9-save-${ownerTag}-day${session.currentDay}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSuccessMsg("ดาวน์โหลดไฟล์สำรอง JSON Save Backup เรียบร้อยแล้ว!");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!user) {
      setErrorMsg("กรุณาเข้าสู่ระบบก่อนนำเข้าไฟล์สำรอง JSON Save Backup");
      return;
    }

    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch("/api/saves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "IMPORT_BACKUP",
          backup: parsed,
          slotLabel: `Imported: ${file.name.replace(/\.json$/i, "")}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.messageTh || "ไม่สามารถนำเข้าไฟล์สำรองได้");
      } else {
        onAuthAndSessionUpdate({
          user,
          saves: data.saves ?? saves,
          session: data.session,
          messageTh: data.messageTh,
        });
        setSuccessMsg(data.messageTh);
      }
    } catch {
      setErrorMsg("ไฟล์ JSON ไม่ถูกต้องหรือเสียหาย");
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[75] bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] rounded-2xl border-2 shadow-2xl flex flex-col overflow-hidden animate-game-window"
        style={{
          backgroundColor: "var(--bbg-panel-solid)",
          borderColor: "var(--bbg-accent)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between gap-3 shrink-0"
          style={{
            backgroundColor: "var(--bbg-panel-alt)",
            borderColor: "var(--bbg-border)",
          }}
        >
          <div className="flex items-center gap-2.5">
            <Cloud
              className="w-5 h-5"
              style={{ color: "var(--bbg-accent)" }}
            />
            <div>
              <h3 className="text-base sm:text-lg font-extrabold">
                {user
                  ? `☁️ Cloud Save & บัญชีผู้เล่น (@${user.displayName})`
                  : "🔐 บันทึกเกม & เข้าสู่ระบบ (Username + Password)"}
              </h3>
              <p className="text-xs" style={{ color: "var(--bbg-muted)" }}>
                เล่นต่อเนื่องได้ทันทีแม้ปิดเกมหรือย้ายอุปกรณ์ • เข้ารหัสผ่านด้วย salted scrypt
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl border text-sm font-bold flex items-center gap-1 cursor-pointer hover:bg-rose-500/20"
            style={{ borderColor: "var(--bbg-border)" }}
          >
            <X className="w-4 h-4" /> ปิด
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {errorMsg && (
            <div
              className="rounded-xl border px-4 py-3 text-sm font-bold"
              style={{
                backgroundColor: "rgba(255, 71, 102, 0.14)",
                borderColor: "var(--bbg-down)",
                color: "#FDA4AF",
              }}
            >
              ⚠️ {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              className="rounded-xl border px-4 py-3 text-sm font-bold flex items-center gap-2"
              style={{
                backgroundColor: "rgba(0, 230, 118, 0.14)",
                borderColor: "var(--bbg-up)",
                color: "#6EE7B7",
              }}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODE A: NOT LOGGED IN (GUEST) -> REGISTER OR LOGIN FORM         */}
          {/* =============================================================== */}
          {!user ? (
            <div className="space-y-5">
              {/* Current Guest Session Info Strip */}
              <div
                className="rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-mono-num"
                style={{
                  backgroundColor: "var(--bbg-panel-alt)",
                  borderColor: "var(--bbg-border)",
                }}
              >
                <div>
                  <span style={{ color: "var(--bbg-muted)" }}>
                    พอร์ตที่กำลังเปิดอยู่ (Guest):{" "}
                  </span>
                  <strong>
                    Day {session.currentDay}/50 ({session.phase})
                  </strong>
                </div>
                <div>
                  NAV{" "}
                  <strong style={{ color: "var(--bbg-accent)" }}>
                    $
                    {session.metrics.navUsd.toLocaleString("en-US", {
                      maximumFractionDigits: 0,
                    })}
                  </strong>{" "}
                  <span
                    style={{
                      color:
                        session.metrics.totalReturnPct >= 0
                          ? "var(--bbg-up)"
                          : "var(--bbg-down)",
                    }}
                  >
                    ({session.metrics.totalReturnPct >= 0 ? "+" : ""}
                    {session.metrics.totalReturnPct.toFixed(2)}%)
                  </span>
                </div>
              </div>

              {/* Tab Switcher */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("REGISTER");
                    setErrorMsg(null);
                  }}
                  className="py-2.5 px-3 rounded-xl border-2 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer transition"
                  style={{
                    backgroundColor:
                      authTab === "REGISTER"
                        ? "#00E676"
                        : "var(--bbg-panel-alt)",
                    borderColor:
                      authTab === "REGISTER" ? "#00E676" : "var(--bbg-border)",
                    color: authTab === "REGISTER" ? "#05080F" : "var(--bbg-text)",
                  }}
                >
                  <UserPlus className="w-4 h-4" />
                  สมัครบัญชีใหม่ &amp; Save พอร์ต
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("LOGIN");
                    setErrorMsg(null);
                  }}
                  className="py-2.5 px-3 rounded-xl border-2 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer transition"
                  style={{
                    backgroundColor:
                      authTab === "LOGIN"
                        ? "var(--bbg-accent)"
                        : "var(--bbg-panel-alt)",
                    borderColor:
                      authTab === "LOGIN"
                        ? "var(--bbg-accent)"
                        : "var(--bbg-border)",
                    color: authTab === "LOGIN" ? "#05080F" : "var(--bbg-text)",
                  }}
                >
                  <LogIn className="w-4 h-4" />
                  เข้าสู่ระบบเพื่อโหลดเซฟต่อ
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4 text-sm">
                <div>
                  <label className="block mb-1.5 font-bold">
                    ชื่อผู้ใช้ (Username):
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    autoComplete="username"
                    placeholder="เช่น trader_max หรือ alpha01 (อังกฤษ/ตัวเลข 3-24 ตัว)"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border font-mono-num"
                    style={{
                      backgroundColor: "var(--bbg-panel-alt)",
                      borderColor: "var(--bbg-border)",
                      color: "var(--bbg-text)",
                    }}
                  />
                </div>

                <div>
                  <label className="block mb-1.5 font-bold">
                    รหัสผ่าน (Password):
                  </label>
                  <div className="relative">
                    <input
                      type={showPwd ? "text" : "password"}
                      required
                      minLength={6}
                      maxLength={100}
                      autoComplete={
                        authTab === "REGISTER"
                          ? "new-password"
                          : "current-password"
                      }
                      placeholder="อย่างน้อย 6 ตัวอักษร"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-4 py-2.5 pr-11 rounded-xl border font-mono-num"
                      style={{
                        backgroundColor: "var(--bbg-panel-alt)",
                        borderColor: "var(--bbg-border)",
                        color: "var(--bbg-text)",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer opacity-70 hover:opacity-100"
                    >
                      {showPwd ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {authTab === "REGISTER" && (
                  <>
                    <div>
                      <label className="block mb-1.5 font-bold">
                        ยืนยันรหัสผ่าน (Confirm Password):
                      </label>
                      <input
                        type={showPwd ? "text" : "password"}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        placeholder="กรอกรหัสผ่านเดิมอีกครั้ง"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border font-mono-num"
                        style={{
                          backgroundColor: "var(--bbg-panel-alt)",
                          borderColor: "var(--bbg-border)",
                          color: "var(--bbg-text)",
                        }}
                      />
                    </div>

                    <label
                      className="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer text-xs sm:text-sm"
                      style={{
                        backgroundColor: "rgba(0, 230, 118, 0.08)",
                        borderColor: "rgba(0, 230, 118, 0.35)",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={keepGuestProgress}
                        onChange={(e) => setKeepGuestProgress(e.target.checked)}
                        className="mt-1 accent-emerald-400"
                      />
                      <span>
                        <strong>
                          บันทึกพอร์ตที่กำลังเล่นอยู่ (Day {session.currentDay} • NAV $
                          {Math.round(session.metrics.navUsd).toLocaleString()})
                        </strong>{" "}
                        โอนเข้าบัญชีนี้ทันทีและเปิด Auto-Save อัตโนมัติ
                      </span>
                    </label>
                  </>
                )}

                {authTab === "LOGIN" && (
                  <label
                    className="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer text-xs sm:text-sm"
                    style={{
                      backgroundColor: "var(--bbg-panel-alt)",
                      borderColor: "var(--bbg-border)",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={saveGuestOnLogin}
                      onChange={(e) => setSaveGuestOnLogin(e.target.checked)}
                      className="mt-1 accent-amber-400"
                    />
                    <span style={{ color: "var(--bbg-muted)" }}>
                      เก็บพอร์ต Guest ปัจจุบัน (Day {session.currentDay}) เพิ่มเข้าเป็นช่องเซฟใหม่ในบัญชีด้วย (หากไม่ติ๊ก ระบบจะโหลดเซฟล่าสุดของบัญชีคุณขึ้นมาเล่นต่อทันที)
                    </span>
                  </label>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3.5 rounded-xl font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-50"
                  style={{
                    backgroundColor:
                      authTab === "REGISTER" ? "#00E676" : "var(--bbg-accent)",
                  }}
                >
                  {authTab === "REGISTER" ? (
                    <>
                      <KeyRound className="w-5 h-5" />
                      {busy
                        ? "กำลังสร้างบัญชีและบันทึก..."
                        : "สมัครบัญชี & บันทึกเกมลง Cloud"}
                    </>
                  ) : (
                    <>
                      <LogIn className="w-5 h-5" />
                      {busy
                        ? "กำลังตรวจสอบและโหลดเซฟ..."
                        : "เข้าสู่ระบบ & เล่นต่อทันที"}
                    </>
                  )}
                </button>
              </form>

              <div
                className="rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                style={{
                  backgroundColor: "var(--bbg-panel-alt)",
                  borderColor: "var(--bbg-border)",
                  color: "var(--bbg-muted)",
                }}
              >
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    รหัสผ่านถูกแฮชด้วย <code>scrypt + random salt</code> และยืนยันสิทธิ์ผ่าน <code>HttpOnly Cookie</code> (อายุ 30 วัน)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="px-3 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 cursor-pointer"
                  style={{
                    borderColor: "var(--bbg-border)",
                    color: "var(--bbg-text)",
                  }}
                >
                  <Download className="w-3.5 h-3.5" /> Export JSON สำรอง
                </button>
              </div>
            </div>
          ) : (
            /* =============================================================== */
            /* MODE B: LOGGED IN -> CLOUD SAVE SLOTS MANAGER + JSON BACKUP     */
            /* =============================================================== */
            <div className="space-y-5">
              {/* Account Status Banner */}
              <div
                className="rounded-2xl border-2 p-4 flex flex-wrap items-center justify-between gap-3"
                style={{
                  backgroundColor: "rgba(0, 230, 118, 0.08)",
                  borderColor: "#00E676",
                }}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-400 text-slate-950 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> AUTO-SAVE เปิดอยู่
                    </span>
                    <span className="font-mono-num font-extrabold text-base">
                      @{user.displayName}
                    </span>
                  </div>
                  <div
                    className="text-xs"
                    style={{ color: "var(--bbg-muted)" }}
                  >
                    ทุกคำสั่งซื้อขาย, การข้ามเวลา และกิจกรรมพี่เลี้ยงจะถูกบันทึกลง Cloud อัตโนมัติ (อัปเดตล่าสุด:{" "}
                    {formatThaiTimestamp(session.updatedAt)})
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLogout}
                  className="px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-rose-500/20 hover:text-rose-300"
                  style={{
                    borderColor: "var(--bbg-border)",
                    backgroundColor: "var(--bbg-panel-solid)",
                  }}
                >
                  <LogOut className="w-4 h-4" /> ออกจากระบบ
                </button>
              </div>

              {/* Manual Checkpoint Save Creator */}
              <div
                className="rounded-xl border p-4 space-y-2.5"
                style={{
                  backgroundColor: "var(--bbg-panel-alt)",
                  borderColor: "var(--bbg-border)",
                }}
              >
                <div className="text-sm font-extrabold flex items-center gap-2">
                  <Save
                    className="w-4 h-4"
                    style={{ color: "var(--bbg-accent)" }}
                  />
                  สร้างจุดเซฟใหม่ (Manual Checkpoint — สูงสุด 10 ช่อง)
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    maxLength={48}
                    value={slotLabel}
                    onChange={(e) => setSlotLabel(e.target.value)}
                    placeholder="ตั้งชื่อเซฟ เช่น ก่อนข่าวใหญ่ Day 5"
                    className="flex-1 px-3.5 py-2 rounded-xl border text-sm"
                    style={{
                      backgroundColor: "var(--bbg-panel-solid)",
                      borderColor: "var(--bbg-border)",
                      color: "var(--bbg-text)",
                    }}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSaveSlot()}
                    className="px-5 py-2.5 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer text-slate-950 shrink-0 disabled:opacity-50"
                    style={{ backgroundColor: "var(--bbg-accent)" }}
                  >
                    <Save className="w-4 h-4" />
                    {busy ? "กำลังบันทึก..." : "บันทึกเซฟใหม่"}
                  </button>
                </div>
              </div>

              {/* Cloud Save Slots List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-sm font-bold">
                  <span>รายการเซฟในบัญชี Cloud ({saves.length} ช่อง)</span>
                  <span
                    className="text-xs font-mono-num"
                    style={{ color: "var(--bbg-muted)" }}
                  >
                    Schema v{session.schemaVersion ?? 1}
                  </span>
                </div>

                {saves.length === 0 ? (
                  <div
                    className="rounded-xl border p-6 text-center text-sm"
                    style={{
                      backgroundColor: "var(--bbg-panel-alt)",
                      borderColor: "var(--bbg-border)",
                      color: "var(--bbg-muted)",
                    }}
                  >
                    ยังไม่มีช่องเซฟ — กดปุ่ม &ldquo;บันทึกเซฟใหม่&rdquo; ด้านบนเพื่อสร้างจุดเซฟแรกได้เลย
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {saves.map((sl) => {
                      const isPos = sl.totalReturnPct >= 0;
                      return (
                        <div
                          key={sl.id}
                          className="rounded-xl border-2 p-3.5 flex flex-wrap items-center justify-between gap-3"
                          style={{
                            backgroundColor: "var(--bbg-panel-alt)",
                            borderColor: sl.isAutoSave
                              ? "#00E676"
                              : "var(--bbg-border)",
                          }}
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {sl.isAutoSave && (
                                <span className="px-2 py-0.2 rounded text-[10px] font-mono-num font-extrabold bg-emerald-500/20 text-emerald-300">
                                  AUTO
                                </span>
                              )}
                              <span className="font-bold text-sm truncate">
                                {sl.slotLabel}
                              </span>
                              <span
                                className="text-xs font-mono-num"
                                style={{ color: "var(--bbg-muted)" }}
                              >
                                • {formatThaiTimestamp(sl.savedAt)}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-num">
                              <span style={{ color: "var(--bbg-accent)" }}>
                                <strong>Day {sl.currentDay}/50</strong> ({sl.phase})
                              </span>
                              <span>
                                NAV{" "}
                                <strong>
                                  $
                                  {sl.navUsd.toLocaleString("en-US", {
                                    maximumFractionDigits: 0,
                                  })}
                                </strong>
                              </span>
                              <span
                                style={{
                                  color: isPos
                                    ? "var(--bbg-up)"
                                    : "var(--bbg-down)",
                                }}
                              >
                                {isPos ? "+" : ""}
                                {sl.totalReturnPct.toFixed(2)}%
                              </span>
                              <span style={{ color: "var(--bbg-down)" }}>
                                MaxDD -{sl.maxDrawdownPct.toFixed(1)}%
                              </span>
                              <span style={{ color: "var(--bbg-muted)" }}>
                                {sl.openPositionsCount} ออเดอร์
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleLoadSlot(sl.id)}
                              className="px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1 cursor-pointer text-slate-950 disabled:opacity-45"
                              style={{ backgroundColor: "var(--bbg-secondary)" }}
                            >
                              <FolderOpen className="w-3.5 h-3.5" /> โหลดเล่นต่อ
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleSaveSlot(sl.id)}
                              title="บันทึกสถานะปัจจุบันทับช่องนี้"
                              className="px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-45 hover:bg-white/5"
                              style={{ borderColor: "var(--bbg-border)" }}
                            >
                              <RefreshCw className="w-3.5 h-3.5" /> ทับ
                            </button>

                            {!sl.isAutoSave && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteSlot(sl.id)}
                                title="ลบช่องเซฟนี้"
                                className="px-2 py-1.5 rounded-lg border text-xs font-bold cursor-pointer hover:bg-rose-500/20 hover:text-rose-300 disabled:opacity-45"
                                style={{ borderColor: "var(--bbg-border)" }}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Offline Portable JSON Export / Import Backup */}
              <div
                className="rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                style={{
                  backgroundColor: "var(--bbg-panel-alt)",
                  borderColor: "var(--bbg-border)",
                }}
              >
                <div>
                  <div className="font-bold">
                    สำรอง/กู้คืนไฟล์เซฟแบบ Offline (.json)
                  </div>
                  <div style={{ color: "var(--bbg-muted)" }}>
                    เก็บไฟล์เซฟไว้ในเครื่องเพื่อย้ายข้ามเซิร์ฟเวอร์หรือเก็บเป็นตัวอย่างการศึกษาได้
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="px-3 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 cursor-pointer hover:bg-white/5"
                    style={{ borderColor: "var(--bbg-border)" }}
                  >
                    <Download className="w-3.5 h-3.5" /> Export JSON
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 cursor-pointer hover:bg-white/5"
                    style={{
                      borderColor: "var(--bbg-secondary)",
                      color: "var(--bbg-secondary)",
                    }}
                  >
                    <Upload className="w-3.5 h-3.5" /> Import JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== "undefined") {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
