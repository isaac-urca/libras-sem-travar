/**
 * Utilitários de criptografia e sessão (sem dependências externas).
 *
 * - Hash de senha: scrypt (salt aleatório por usuário).
 * - Tokens de sessão/recuperação: bytes aleatórios; no banco só guardamos
 *   o hash SHA-256, então um vazamento do SQLite não expõe tokens válidos.
 */
import {
  createHash,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const SCRYPT_KEYLEN = 64;

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password, stored) {
  if (typeof stored !== "string") return false;
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  try {
    const derived = scryptSync(password, salt, SCRYPT_KEYLEN);
    const expected = Buffer.from(hash, "hex");
    if (expected.length !== derived.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function createToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function newId() {
  return randomUUID();
}

export function addHours(hours) {
  return new Date(Date.now() + hours * 60 * 60 * 1000)
    .toISOString()
    .replace("T", " ")
    .slice(0, 19);
}

/** Valida o formato mínimo exigido (6 caracteres). */
export function isWeakPassword(password) {
  return typeof password !== "string" || password.length < 6;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email) {
  return typeof email === "string" && EMAIL_RE.test(email.trim());
}

/** Serializa o usuário sem expor dados sensíveis. */
export function toPublicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.full_name ?? "",
    avatarUrl: row.avatar_url ?? null,
    provider: row.provider ?? "password",
    createdAt: row.created_at,
  };
}

/**
 * Perfil público (tabela `profiles`): o que o cliente pode ver/editar.
 * `role` e `current_day` são lidos pelo servidor a cada requisição
 * autenticada para montar o contexto de autorização.
 */
export function toPublicProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name ?? "",
    avatarUrl: row.avatar_url ?? null,
    role: row.role ?? "user",
    currentDay: Number(row.current_day ?? 1),
    createdAt: row.created_at ?? null,
    updatedAt: row.updated_at ?? null,
  };
}
