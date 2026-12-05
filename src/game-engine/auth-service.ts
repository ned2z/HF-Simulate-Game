import { db } from "@/db";
import { authSessions, users } from "@/db/schema";
import crypto from "crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";

export const AUTH_COOKIE_NAME = "alpha9_auth_token";
export const GUEST_SESSION_COOKIE_NAME = "alpha9_guest_sid";
const SESSION_TTL_DAYS = 30;
const SESSION_TTL_MS = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

export interface AuthenticatedUser {
  id: string;
  username: string; // normalized lowercase
  displayName: string; // original casing
  createdAt: string;
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateCredentials(
  usernameRaw: unknown,
  passwordRaw: unknown
):
  | { ok: true; username: string; displayName: string; password: string }
  | { ok: false; messageTh: string } {
  if (typeof usernameRaw !== "string" || typeof passwordRaw !== "string") {
    return { ok: false, messageTh: "กรุณากรอกชื่อผู้ใช้และรหัสผ่านให้ครบถ้วน" };
  }

  const displayName = usernameRaw.trim();
  const username = normalizeUsername(displayName);
  const password = passwordRaw;

  if (username.length < 3 || username.length > 24) {
    return {
      ok: false,
      messageTh: "ชื่อผู้ใช้ (Username) ต้องมีอย่างน้อย 3–24 ตัวอักษร",
    };
  }

  if (!/^[a-zA-Z0-9._-]+$/.test(displayName)) {
    return {
      ok: false,
      messageTh:
        "ชื่อผู้ใช้ใช้ได้เฉพาะตัวอักษรอังกฤษ (a-z), ตัวเลข (0-9) และสัญลักษณ์ . _ - เท่านั้น",
    };
  }

  if (password.length < 6 || password.length > 100) {
    return {
      ok: false,
      messageTh: "รหัสผ่าน (Password) ต้องมีความยาวอย่างน้อย 6 ตัวอักษร",
    };
  }

  return { ok: true, username, displayName, password };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function generateUserId(): string {
  return `USR_${Date.now().toString(36).toUpperCase()}_${crypto
    .randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;
}

export function shouldUseSecureCookie(req?: Request): boolean {
  if (process.env.VERCEL === "1") return true;
  const proto = req?.headers.get("x-forwarded-proto");
  if (proto === "https") return true;
  if (req?.url?.startsWith("https://")) return true;
  return false;
}

export async function createAuthSessionForUser(userId: string): Promise<{
  rawToken: string;
  expiresAt: Date;
}> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(authSessions).values({
    tokenHash,
    userId,
    expiresAt,
  });

  // Opportunistically clean up expired sessions (non-blocking)
  db.delete(authSessions)
    .where(lt(authSessions.expiresAt, new Date()))
    .catch(() => {});

  return { rawToken, expiresAt };
}

export async function setAuthCookie(
  rawToken: string,
  expiresAt: Date,
  req?: Request
) {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    expires: expiresAt,
  });
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function setGuestSessionCookie(sessionId: string, req?: Request) {
  const cookieStore = await cookies();
  cookieStore.set(GUEST_SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: SESSION_TTL_DAYS * 24 * 60 * 60,
  });
}

export async function getGuestSessionIdFromCookie(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    return cookieStore.get(GUEST_SESSION_COOKIE_NAME)?.value ?? null;
  } catch {
    return null;
  }
}

export async function getCurrentAuthUser(): Promise<AuthenticatedUser | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();

    const rows = await db
      .select({
        userId: users.id,
        username: users.username,
        displayName: users.displayName,
        createdAt: users.createdAt,
      })
      .from(authSessions)
      .innerJoin(users, eq(authSessions.userId, users.id))
      .where(
        and(
          eq(authSessions.tokenHash, tokenHash),
          gt(authSessions.expiresAt, now)
        )
      )
      .limit(1);

    if (rows.length === 0) return null;

    const row = rows[0];
    return {
      id: row.userId,
      username: row.username,
      displayName: row.displayName,
      createdAt: row.createdAt.toISOString(),
    };
  } catch {
    return null;
  }
}

export async function registerUserAccount(params: {
  username: string;
  password: string;
}): Promise<
  | { ok: true; user: AuthenticatedUser }
  | { ok: false; messageTh: string; status: number }
> {
  const checked = validateCredentials(params.username, params.password);
  if (!checked.ok) {
    return { ok: false, messageTh: checked.messageTh, status: 400 };
  }

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, checked.username))
    .limit(1);

  if (existing.length > 0) {
    return {
      ok: false,
      messageTh: `ชื่อผู้ใช้ "${checked.displayName}" ถูกใช้งานแล้ว กรุณาเลือกชื่ออื่นหรือเข้าสู่ระบบ`,
      status: 409,
    };
  }

  const id = generateUserId();
  const passwordHash = hashPassword(checked.password);

  const [created] = await db
    .insert(users)
    .values({
      id,
      username: checked.username,
      displayName: checked.displayName,
      passwordHash,
    })
    .returning();

  return {
    ok: true,
    user: {
      id: created.id,
      username: created.username,
      displayName: created.displayName,
      createdAt: created.createdAt.toISOString(),
    },
  };
}

export async function authenticateUserAccount(params: {
  username: string;
  password: string;
}): Promise<
  | { ok: true; user: AuthenticatedUser }
  | { ok: false; messageTh: string; status: number }
> {
  if (
    typeof params.username !== "string" ||
    typeof params.password !== "string" ||
    !params.username.trim() ||
    !params.password
  ) {
    return {
      ok: false,
      messageTh: "กรุณากรอกชื่อผู้ใช้และรหัสผ่านให้ครบถ้วน",
      status: 400,
    };
  }

  const normalized = normalizeUsername(params.username);
  const found = await db
    .select()
    .from(users)
    .where(eq(users.username, normalized))
    .limit(1);

  if (found.length === 0) {
    return {
      ok: false,
      messageTh: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง",
      status: 401,
    };
  }

  const userRow = found[0];
  if (!verifyPassword(params.password, userRow.passwordHash)) {
    return {
      ok: false,
      messageTh: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง",
      status: 401,
    };
  }

  return {
    ok: true,
    user: {
      id: userRow.id,
      username: userRow.username,
      displayName: userRow.displayName,
      createdAt: userRow.createdAt.toISOString(),
    },
  };
}

export async function revokeCurrentAuthSession() {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;
    if (rawToken) {
      await db
        .delete(authSessions)
        .where(eq(authSessions.tokenHash, hashSessionToken(rawToken)));
    }
  } finally {
    await clearAuthCookie();
  }
}
