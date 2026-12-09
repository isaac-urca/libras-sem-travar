/**
 * Serviço de identidade — cadastro, login, Google, recuperação e sessão.
 *
 * Todos os métodos lançam `AuthError` com `code` + `message` em português,
 * seguindo o contrato de erros pedido no app (front traduz o display).
 */
import { storage } from "./db.mjs";
import {
  addHours,
  createToken,
  hashPassword,
  hashToken,
  isWeakPassword,
  isValidEmail,
  newId,
  toPublicProfile,
  toPublicUser,
  verifyPassword,
} from "./auth-utils.mjs";

export class AuthError extends Error {
  constructor(code, status, message) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export const ERRORS = {
  invalid_credentials: () =>
    new AuthError("invalid_credentials", 401, "E-mail ou senha incorretos."),
  email_in_use: () =>
    new AuthError(
      "email_in_use",
      409,
      "Este e-mail já está cadastrado em nossa base.",
    ),
  weak_password: () =>
    new AuthError(
      "weak_password",
      422,
      "A senha informada não atende aos requisitos mínimos.",
    ),
  invalid_email: () =>
    new AuthError("invalid_email", 422, "Informe um e-mail válido."),
  invalid_payload: () =>
    new AuthError("invalid_payload", 400, "Preencha os campos obrigatórios."),
  unauthorized: () =>
    new AuthError("unauthorized", 401, "Sua sessão expirou. Entre novamente."),
  invalid_token: () =>
    new AuthError(
      "invalid_token",
      400,
      "Link de recuperação inválido ou expirado.",
    ),
  google_disabled: () =>
    new AuthError(
      "google_disabled",
      503,
      "O login com Google ainda não está configurado neste ambiente.",
    ),
};

const SESSION_DAYS = 30;
const SESSION_DAYS_SHORT = 1; // quando "Lembrar de mim" não está marcado
const RESET_MINUTES = 60;

function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

/* ------------------------------------------------------------------ */
/* Cadastro / Login por e-mail                                         */
/* ------------------------------------------------------------------ */

export function register({ email, password, fullName }, userAgent) {
  const normalized = normalizeEmail(email);
  if (!normalized || !password) throw ERRORS.invalid_payload();
  if (!isValidEmail(normalized)) throw ERRORS.invalid_email();
  if (isWeakPassword(password)) throw ERRORS.weak_password();

  const existing = storage.findUserByEmail(normalized);
  if (existing) throw ERRORS.email_in_use();

  const user = storage.createUser({
    id: newId(),
    email: normalized,
    fullName: typeof fullName === "string" && fullName.trim() ? fullName.trim() : null,
    passwordHash: hashPassword(password),
    provider: "password",
  });

  const session = issueSession(user.id, userAgent, true);
  return authPayload(user, session);
}

export function login({ email, password, remember = false }, userAgent) {
  const normalized = normalizeEmail(email);
  if (!normalized || !password) throw ERRORS.invalid_payload();
  if (!isValidEmail(normalized)) throw ERRORS.invalid_email();

  const user = storage.findUserByEmail(normalized);
  // Mesma resposta para e-mail inexistente ou senha errada (evita enumeração).
  if (!user || !user.password_hash || !verifyPassword(password, user.password_hash)) {
    throw ERRORS.invalid_credentials();
  }

  const session = issueSession(user.id, userAgent, Boolean(remember));
  return authPayload(user, session);
}

/* ------------------------------------------------------------------ */
/* Google (OAuth)                                                      */
/* ------------------------------------------------------------------ */

/**
 * Troca o `credential` (JWT do Google Identity Services) por uma sessão.
 *
 * O token é verificado junto ao endpoint oficial do Google (`tokeninfo`),
 * que valida assinatura e expiração. Opcionalmente exigimos que o `aud`
 * case com GOOGLE_CLIENT_ID quando a variável está definida.
 */
export async function loginWithGoogle({ credential }, userAgent) {
  if (typeof credential !== "string" || credential.length === 0) {
    throw ERRORS.google_disabled();
  }

  const expectedAudience = process.env.GOOGLE_CLIENT_ID;

  // Modo demonstração: sem GOOGLE_CLIENT_ID configurado, esta credencial
  // específica cria/entra numa conta de demonstração. Em produção, defina
  // GOOGLE_CLIENT_ID para validar tokens reais do Google.
  if (credential === "demo-google-account" && !expectedAudience) {
    let demoUser = storage.findUserByEmail("aluno.demo@google.local");
    if (!demoUser) {
      demoUser = storage.createUser({
        id: newId(),
        email: "aluno.demo@google.local",
        fullName: "Aluno(a) Demonstração",
        avatarUrl: null,
        provider: "google",
      });
    }
    const session = issueSession(demoUser.id, userAgent, true);
    return authPayload(demoUser, session);
  }

  let payload;
  try {
    const response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!response.ok) throw new Error(`tokeninfo ${response.status}`);
    payload = await response.json();
  } catch {
    throw new AuthError(
      "google_unreachable",
      502,
      "Não foi possível validar o login com Google. Tente novamente.",
    );
  }

  if (expectedAudience && payload.aud !== expectedAudience) {
    throw new AuthError("google_invalid", 401, "Não foi possível validar o login com Google.");
  }

  const email = normalizeEmail(payload.email);
  if (!email || payload.email_verified === "false") {
    throw new AuthError("google_invalid", 401, "Conta Google sem e-mail verificado.");
  }

  let user = storage.findUserByEmail(email);
  if (!user) {
    user = storage.createUser({
      id: newId(),
      email,
      fullName: payload.name ?? null,
      avatarUrl: payload.picture ?? null,
      provider: "google",
    });
  } else if (!user.avatar_url && payload.picture) {
    user = storage.updateUser(user.id, { avatar_url: payload.picture });
  }

  const session = issueSession(user.id, userAgent, true);
  return authPayload(user, session);
}

/* ------------------------------------------------------------------ */
/* Recuperação de senha                                                */
/* ------------------------------------------------------------------ */

/**
 * Cria o pedido de recuperação. Resposta sempre "ok" para não revelar
 * quais e-mails existem. Em desenvolvimento, devolve o código no console.
 */
export function requestPasswordReset({ email }) {
  const normalized = normalizeEmail(email);
  if (!normalized) throw ERRORS.invalid_payload();
  if (!isValidEmail(normalized)) throw ERRORS.invalid_email();

  const user = storage.findUserByEmail(normalized);
  if (!user) return { delivered: true };

  const token = createToken();
  const code = String(Math.floor(100000 + Math.random() * 900000));
  storage.createPasswordReset({
    id: newId(),
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt: addMinutes(RESET_MINUTES),
  });

  // Sem provedor de e-mail configurado: registramos no console para que o
  // link possa ser aberto manualmente em desenvolvimento.
  const origin = process.env.APP_ORIGIN ?? "http://localhost:5173";
  console.info(
    `[auth] Link de recuperação para ${normalized} (expira em ${RESET_MINUTES} min): ` +
      `${origin}/redefinir-senha?token=${token}  (código alternativo: ${code})`,
  );

  return { delivered: true };
}

function addMinutes(minutes) {
  return new Date(Date.now() + minutes * 60 * 1000)
    .toISOString()
    .replace("T", " ")
    .slice(0, 19);
}

export function resetPassword({ token, password }) {
  if (typeof token !== "string" || token.length === 0) throw ERRORS.invalid_token();
  if (isWeakPassword(password)) throw ERRORS.weak_password();

  const reset = storage.findPasswordResetByHash(hashToken(token));
  if (!reset || reset.used_at) throw ERRORS.invalid_token();
  if (reset.expires_at <= new Date().toISOString().replace("T", " ").slice(0, 19)) {
    throw ERRORS.invalid_token();
  }

  storage.updateUser(reset.user_id, {
    password_hash: hashPassword(password),
    updated_at: new Date().toISOString(),
  });
  storage.markPasswordResetUsed(reset.id);
  // Toda sessão antiga é invalidada após a troca de credencial.
  storage.revokeAllSessions(reset.user_id);

  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Sessões                                                             */
/* ------------------------------------------------------------------ */

function issueSession(userId, userAgent, remember) {
  const token = createToken();
  const days = remember ? SESSION_DAYS : SESSION_DAYS_SHORT;
  const expiresAt = addHours(days * 24);
  storage.createSession({ id: token, userId, userAgent, expiresAt });
  return { token, expiresAt };
}

/** Envelopa usuário + sessão no contrato esperado pelo cliente. */
function authPayload(user, issued) {
  return {
    user: toPublicUser(user),
    profile: toPublicProfile(storage.findProfileById(user.id)),
    session: { token: issued.token, expiresAt: issued.expiresAt },
  };
}

/** Retorna `{ user, session }` para um token válido, ou lança `unauthorized`. */
export function getSession(token) {
  if (typeof token !== "string" || token.length === 0) throw ERRORS.unauthorized();

  const row = storage.findSessionWithUser(token);
  if (!row || row.revoked_at) throw ERRORS.unauthorized();

  const now = new Date().toISOString().replace("T", " ").slice(0, 19);
  if (row.expires_at <= now) {
    storage.revokeSession(token);
    throw ERRORS.unauthorized();
  }

  // A linha vem do JOIN sessions×users: `row.id` é o id da SESSÃO, então a
  // identidade do usuário precisa ser montada explicitamente a partir de
  // `user_id` (sem depender de colisão de nomes nas colunas selecionadas).
  const userId = row.user_id;
  const profile = storage.findProfileById(userId);
  // Conta bloqueada no painel admin não mantém sessão ativa.
  if (profile && profile.is_active === 0) {
    storage.revokeSession(token);
    throw ERRORS.unauthorized();
  }
  return {
    user: {
      id: userId,
      email: row.email,
      name: row.full_name ?? "",
      avatarUrl: row.avatar_url ?? null,
      provider: row.provider ?? "password",
      createdAt: row.created_at,
    },
    profile: toPublicProfile(storage.findProfileById(userId)),
    session: { token, expiresAt: row.expires_at },
  };
}

export function logout(token) {
  if (typeof token === "string" && token.length > 0) storage.revokeSession(token);
  return { ok: true };
}

/**
 * Resolve a identidade autenticada de uma requisição.
 *
 * Usado pelas rotas de conteúdo/progresso: o `user_id` NUNCA vem do cliente,
 * apenas do token validado aqui (com o `role` lido de `profiles`).
 * @returns {{ user: { id: string, role: string }, email: string } | null}
 */
export function resolveAuth(token) {
  if (typeof token !== "string" || token.length === 0) return null;
  try {
    const { user } = getSession(token);
    const profile = storage.findProfileById(user.id);
    if (!profile) return null;
    return { user: { id: user.id, role: profile.role }, email: user.email };
  } catch {
    return null;
  }
}
