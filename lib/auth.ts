import { scryptSync, randomBytes, timingSafeEqual, createHmac } from "node:crypto";

// 密码哈希（scrypt，零依赖）+ 会话签名（HMAC-SHA256）。仅服务端。

const SCRYPT_N = 16384,
  SCRYPT_r = 8,
  SCRYPT_p = 1,
  KEYLEN = 32;

// 会话有效期（服务端强制）。
const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7; // 7d
const DEV_PLACEHOLDER_SECRET = "dev-only-change-me-3f9c1a7e2b8d4f6a";

export function hashPassword(plain: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(plain, salt, KEYLEN, { N: SCRYPT_N, r: SCRYPT_r, p: SCRYPT_p });
  return `scrypt$${SCRYPT_N}$${SCRYPT_r}$${SCRYPT_p}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifyPassword(plain: string, stored: string | null): boolean {
  if (!stored) return false;
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, N, r, p, saltB64, hashB64] = parts;
  const salt = Buffer.from(saltB64, "base64");
  const expected = Buffer.from(hashB64, "base64");
  const actual = scryptSync(plain, salt, expected.length, { N: +N, r: +r, p: +p });
  // 长度守卫：timingSafeEqual 在长度不一致时抛错
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export type SessionPayload = { uid: string; aud: "store" | "platform"; iat: number };

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET not set");
  // 生产环境拒绝弱/默认密钥（HMAC 是唯一防伪保证）。
  if (process.env.NODE_ENV === "production" && (s === DEV_PLACEHOLDER_SECRET || s.length < 32)) {
    throw new Error("SESSION_SECRET must be a strong, non-default value (>=32 chars) in production");
  }
  return s;
}

const b64url = (b: Buffer) => b.toString("base64url");

export function signSession(payload: SessionPayload): string {
  const body = b64url(Buffer.from(JSON.stringify(payload)));
  const sig = b64url(createHmac("sha256", secret()).update(body).digest());
  return `${body}.${sig}`;
}

export function verifySession(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = b64url(createHmac("sha256", secret()).update(body).digest());
  const a = Buffer.from(sig),
    b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionPayload;
    if (!p.uid || (p.aud !== "store" && p.aud !== "platform")) return null;
    // 服务端强制有效期（cookie maxAge 仅为浏览器侧提示）。
    if (typeof p.iat !== "number" || Date.now() - p.iat > SESSION_MAX_AGE_MS) return null;
    return p;
  } catch {
    return null;
  }
}
