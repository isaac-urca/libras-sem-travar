/**
 * API de autenticação + conteúdo — servida como middleware do Vite dev server.
 *
 * Rotas de identidade (montadas em /api/auth):
 *   POST /register          { email, password, fullName }   → { user, profile, session }
 *   POST /login             { email, password, remember }    → { user, profile, session }
 *   POST /google            { credential }                   → { user, profile, session }
 *   POST /forgot-password   { email }                        → { delivered }
 *   POST /reset-password    { token, password }              → { ok }
 *   GET  /session           (Bearer)                         → { user, profile, session }
 *   POST /logout            (Bearer)                         → { ok }
 *
 * Rotas de conteúdo/progresso (montadas em /api/app) — todas exigem Bearer:
 *   GET   /missions                          → { missions }
 *   GET   /missions/:id                      → { mission }
 *   POST  /missions/:id/start                → { progress }
 *   POST  /missions/:id/complete { notes? }  → { progress, currentDay, completedMissions }
 *   GET   /missions/:id/note                 → { note }
 *   PUT   /missions/:id/note { content }     → { note, deleted }
 *   DELETE /missions/:id/note                → { deleted, missionId }
 *   GET   /review                            → { days, categories, signs }
 *   POST  /signs/:signId/save                → { saved, signId }
 *   GET   /saved-signs                       → { signs }
 *   GET   /progress                          → { summary }
 *   GET   /profile                           → { profile }
 *   PATCH /profile { fullName?, avatarUrl?, currentDay? } → { profile }
 *   GET   /support                           → { tickets } do próprio aluno
 *   POST  /support { category, message, missionDay? } → { ticket }
 *
 * O token de sessão volta no corpo e o cliente o guarda no localStorage,
 * sendo reenviado como `Authorization: Bearer <token>` a cada chamada.
 */
import { AuthError } from "./auth-service.mjs";
import {
  getSession,
  login,
  loginWithGoogle,
  logout,
  register,
  requestPasswordReset,
  resetPassword,
} from "./auth-service.mjs";
import {
  completeMission,
  getMissionDetails,
  getMissionsWithUserProgress,
  getProfile,
  getProgressSummary,
  listSavedSigns,
  requireAuth,
  startMission,
  toggleSaveSign,
  updateProfile,
} from "./content-service.mjs";
import {
  deleteMissionNote,
  getMissionNote,
  saveMissionNote,
} from "./notes-service.mjs";
import { getReviewCatalog } from "./review-service.mjs";
import { createTicket, listOwnTickets } from "./admin-service.mjs";

const MAX_BODY_BYTES = 16 * 1024;

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new AuthError("payload_too_large", 413, "Requisição muito grande."));
        req.destroy();
        return;
      }
      raw += chunk;
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new AuthError("invalid_json", 400, "Formato de requisição inválido."));
      }
    });
    req.on("error", reject);
  });
}

function send(res, status, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(body);
}

function bearerToken(req) {
  const header = req.headers.authorization ?? "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
}

/** Detecta a rota considerando que o Connect remove o prefixo do mount. */
function routePath(req, base) {
  const raw = req.url ?? "/";
  const pathname = new URL(raw, "http://localhost").pathname;
  return (pathname.replace(new RegExp(`^${base}`), "") || "/").replace(/\/+$/, "") || "/";
}

function readQuery(req) {
  const raw = req.url ?? "/";
  return new URL(raw, "http://localhost").searchParams;
}

async function handle(req, res) {
  const path = routePath(req, "/api/auth");
  const method = req.method ?? "GET";

  // Simula latência mínima para estados de loading visíveis no dev.
  await new Promise((resolve) => setTimeout(resolve, 120));

  if (method === "GET" && path === "/session") {
    const result = getSession(bearerToken(req));
    return send(res, 200, result);
  }

  if (method === "POST") {
    const body = await readBody(req);
    const userAgent = String(req.headers["user-agent"] ?? "");

    switch (path) {
      case "/register":
        return send(res, 201, register(body, userAgent));
      case "/login":
        return send(res, 200, login(body, userAgent));
      case "/google":
        return send(res, 200, await loginWithGoogle(body, userAgent));
      case "/forgot-password":
        return send(res, 200, requestPasswordReset(body));
      case "/reset-password":
        return send(res, 200, resetPassword(body));
      case "/logout":
        return send(res, 200, logout(bearerToken(req)));
      default:
        return send(res, 404, {
          error: { code: "not_found", message: "Rota não encontrada." },
        });
    }
  }

  return send(res, 405, {
    error: { code: "method_not_allowed", message: "Método não permitido." },
  });
}

/**
 * Rotas de conteúdo/progresso. A identidade vem do Bearer validado no
 * servidor (`requireAuth`) — nunca de parâmetros do cliente.
 */
async function handleApp(req, res) {
  const path = routePath(req, "/api/app");
  const method = req.method ?? "GET";

  if (method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  const auth = requireAuth(bearerToken(req));
  const segments = path.split("/").filter(Boolean);

  if (method === "GET" && path === "/missions") {
    return send(res, 200, { missions: getMissionsWithUserProgress(auth) });
  }

  if (segments[0] === "missions" && segments.length >= 2) {
    const missionId = segments[1];

    if (method === "GET" && segments.length === 2) {
      return send(res, 200, { mission: getMissionDetails(auth, missionId) });
    }

    if (method === "POST" && segments[2] === "start" && segments.length === 3) {
      return send(res, 200, { progress: startMission(auth, missionId) });
    }

    if (method === "POST" && segments[2] === "complete" && segments.length === 3) {
      const body = await readBody(req);
      return send(res, 200, completeMission(auth, missionId, body.notes));
    }

    // Anotações pessoais do aluno (CRUD do bloco "Praticar").
    if (segments[2] === "note" && segments.length === 3) {
      if (method === "GET") {
        return send(res, 200, { note: getMissionNote(auth, missionId) });
      }
      if (method === "PUT" || method === "POST") {
        const body = await readBody(req);
        return send(res, 200, saveMissionNote(auth, missionId, body.content));
      }
      if (method === "DELETE") {
        return send(res, 200, deleteMissionNote(auth, missionId));
      }
    }
  }

  if (method === "GET" && path === "/review") {
    return send(res, 200, getReviewCatalog(auth));
  }

  if (
    method === "POST" &&
    segments[0] === "signs" &&
    segments[2] === "save" &&
    segments.length === 3
  ) {
    return send(res, 200, toggleSaveSign(auth, segments[1]));
  }

  if (method === "GET" && path === "/saved-signs") {
    return send(res, 200, { signs: listSavedSigns(auth) });
  }

  if (method === "GET" && path === "/progress") {
    return send(res, 200, { summary: getProgressSummary(auth) });
  }

  if (path === "/profile") {
    if (method === "GET") return send(res, 200, { profile: getProfile(auth) });
    if (method === "PATCH" || method === "PUT") {
      const body = await readBody(req);
      return send(res, 200, { profile: updateProfile(auth, body) });
    }
  }

  // Diagnóstico opcional: devolve o contexto usado pelo "RLS".
  if (method === "GET" && path === "/whoami") {
    void readQuery;
    return send(res, 200, { user: auth.user });
  }

  // Central de Suporte: o aluno só enxerga e cria os próprios chamados.
  if (path === "/support") {
    if (method === "GET") {
      return send(res, 200, { tickets: listOwnTickets(auth) });
    }
    if (method === "POST") {
      const body = await readBody(req);
      return send(res, 201, { ticket: createTicket(auth, body) });
    }
  }

  return send(res, 404, {
    error: { code: "not_found", message: "Rota não encontrada." },
  });
}

function errorHandler(label) {
  return (error, res) => {
    if (error instanceof AuthError) {
      return send(res, error.status, {
        error: { code: error.code, message: error.message },
      });
    }
    console.error(`[${label}] erro inesperado:`, error);
    return send(res, 500, {
      error: {
        code: "server_error",
        message:
          "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.",
      },
    });
  };
}

/** Plugin Vite que expõe a API de autenticação e a de conteúdo. */
export function authApiPlugin() {
  return {
    name: "libras-auth-api",
    configureServer(server) {
      server.middlewares.use("/api/auth", async (req, res, next) => {
        try {
          await handle(req, res);
        } catch (error) {
          void next;
          errorHandler("auth")(error, res);
        }
      });

      server.middlewares.use("/api/app", async (req, res) => {
        try {
          await handleApp(req, res);
        } catch (error) {
          errorHandler("app")(error, res);
        }
      });
    },
  };
}

export { handle, handleApp, errorHandler };
