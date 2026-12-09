/**
 * Cliente HTTP da API de autenticação (SQLite) + sessão persistida.
 *
 * O token opaco fica no localStorage e é enviado como Bearer em cada
 * chamada. Todas as falhas de rede são convertidas em `ApiError` com a
 * mensagem padrão "Não foi possível conectar ao servidor..." para que a
 * UI sempre tenha um texto amigável em português.
 */

const API_BASE = "/api/auth";
const TOKEN_KEY = "lst-auth-token";

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  provider: "password" | "google" | string;
  createdAt: string;
}

export interface AuthSession {
  token: string;
  expiresAt: string;
}

export interface Credentials {
  user: PublicUser;
  session: AuthSession;
}

export type AuthErrorCode =
  | "invalid_credentials"
  | "email_in_use"
  | "weak_password"
  | "invalid_email"
  | "invalid_payload"
  | "unauthorized"
  | "invalid_token"
  | "google_disabled"
  | "google_invalid"
  | "google_unreachable"
  | "server_error"
  | "network_error";

export class ApiError extends Error {
  code: AuthErrorCode;
  status: number;

  constructor(code: AuthErrorCode, message: string, status = 0) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

const NETWORK_MESSAGE =
  "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function storeToken(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* ambiente sem storage */
  }
}

export function clearStoredToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ambiente sem storage */
  }
}

async function request<T>(
  path: string,
  { method = "GET", body }: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("network_error", NETWORK_MESSAGE);
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const error = (payload as { error?: { code?: AuthErrorCode; message?: string } })?.error;
    const code = error?.code ?? (response.status >= 500 ? "server_error" : "network_error");
    const message = error?.message ?? NETWORK_MESSAGE;
    throw new ApiError(code, message, response.status);
  }

  return payload as T;
}

export const authApi = {
  register(input: { fullName: string; email: string; password: string }) {
    return request<Credentials>("/register", { method: "POST", body: input });
  },

  login(input: { email: string; password: string; remember: boolean }) {
    return request<Credentials>("/login", { method: "POST", body: input });
  },

  loginWithGoogle(credential: string) {
    return request<Credentials>("/google", { method: "POST", body: { credential } });
  },

  requestPasswordReset(email: string) {
    return request<{ delivered: boolean }>("/forgot-password", {
      method: "POST",
      body: { email },
    });
  },

  resetPassword(input: { token: string; password: string }) {
    return request<{ ok: boolean }>("/reset-password", { method: "POST", body: input });
  },

  getSession() {
    return request<Credentials>("/session");
  },

  logout() {
    return request<{ ok: boolean }>("/logout", { method: "POST" });
  },
};

/** Traduz qualquer erro em mensagem amigável (fallback em português). */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return NETWORK_MESSAGE;
}
