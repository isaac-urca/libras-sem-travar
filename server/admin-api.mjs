/**
 * API da Área Administrativa — montada em /api/admin pelo Vite dev server.
 *
 * TODAS as rotas validam o Bearer token e o papel `admin` no backend
 * (`requireAdmin`). O cliente nunca decide permissão.
 *
 *   GET    /overview                      → métricas + funil + atividades
 *   GET    /students?search=&plan=&status= → lista de alunos (filtrada no cliente)
 *   GET    /students/:id                  → detalhes (progresso, notas, IA)
 *   PATCH  /students/:id/role   { role }
 *   PATCH  /students/:id/plan   { plan }
 *   PATCH  /students/:id/active { isActive }
 *   POST   /students/:id/reset-progress
 *   GET    /content                       → 7 missões + sinais
 *   PATCH  /missions/:id                  → editar missão
 *   POST   /missions/:id/signs            → criar sinal
 *   PATCH  /signs/:id                     → editar sinal
 *   DELETE /signs/:id                     → excluir sinal
 *   POST   /signs/:id/move { direction }  → reordenar sinal
 *   GET    /ai-logs?negative=1&feedback=  → auditoria do Tutor IA
 *   GET    /tickets?status=&category=     → chamados + contadores
 *   PATCH  /tickets/:id { status, adminNotes }
 */
import { AuthError } from "./auth-service.mjs";
import { requireAuth } from "./content-service.mjs";
import {
  createSign,
  deleteSign,
  getAdminMissions,
  getAdminOverview,
  getAiLogs,
  getRecentActivity,
  getStudentDetails,
  getTickets,
  listStudents,
  reorderSign,
  resetStudentProgress,
  setStudentActive,
  setStudentPlan,
  setStudentRole,
  updateMission,
  updateSign,
  updateTicket,
} from "./admin-service.mjs";

const MAX_BODY_BYTES = 64 * 1024;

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
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function bearerToken(req) {
  const header = req.headers.authorization ?? "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
}

/** Resolve a identidade e exige `role === 'admin'`. */
function requireAdmin(req) {
  const auth = requireAuth(bearerToken(req));
  if (auth.user.role !== "admin") {
    throw new AuthError("forbidden", 403, "Acesso restrito a administradores.");
  }
  return auth;
}

async function handleAdmin(req, res) {
  const url = new URL(req.url ?? "/", "http://localhost");
  const path = url.pathname.replace(/^\/api\/admin/, "").replace(/\/+$/, "") || "/";
  const method = req.method ?? "GET";
  const query = url.searchParams;
  const segments = path.split("/").filter(Boolean);

  if (method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  // Latência mínima para os skeletons serem visíveis no dev.
  await new Promise((resolve) => setTimeout(resolve, 90));

  const auth = requireAdmin(req);

  if (method === "GET" && path === "/overview") {
    return send(res, 200, {
      overview: getAdminOverview(auth),
      activity: getRecentActivity(auth, 10),
    });
  }

  if (method === "GET" && path === "/students") {
    return send(res, 200, { students: listStudents(auth) });
  }

  if (segments[0] === "students" && segments.length >= 2) {
    const studentId = decodeURIComponent(segments[1]);

    if (method === "GET" && segments.length === 2) {
      return send(res, 200, getStudentDetails(auth, studentId));
    }

    if (method === "PATCH" && segments[2] === "role") {
      const body = await readBody(req);
      return send(res, 200, { student: setStudentRole(auth, studentId, body.role) });
    }

    if (method === "PATCH" && segments[2] === "plan") {
      const body = await readBody(req);
      return send(res, 200, { student: setStudentPlan(auth, studentId, body.plan) });
    }

    if (method === "PATCH" && segments[2] === "active") {
      const body = await readBody(req);
      return send(res, 200, {
        student: setStudentActive(auth, studentId, body.isActive === true),
      });
    }

    if (method === "POST" && segments[2] === "reset-progress") {
      return send(res, 200, { result: resetStudentProgress(auth, studentId) });
    }
  }

  if (method === "GET" && path === "/content") {
    return send(res, 200, { missions: getAdminMissions(auth) });
  }

  if (segments[0] === "missions" && segments.length === 2 && method === "PATCH") {
    const body = await readBody(req);
    return send(res, 200, {
      mission: updateMission(auth, decodeURIComponent(segments[1]), body),
    });
  }

  if (
    segments[0] === "missions" &&
    segments[2] === "signs" &&
    segments.length === 3 &&
    method === "POST"
  ) {
    const body = await readBody(req);
    return send(res, 201, {
      sign: createSign(auth, decodeURIComponent(segments[1]), body),
    });
  }

  if (segments[0] === "signs" && segments.length >= 2) {
    const signId = decodeURIComponent(segments[1]);

    if (method === "PATCH" && segments.length === 2) {
      const body = await readBody(req);
      return send(res, 200, { sign: updateSign(auth, signId, body) });
    }

    if (method === "DELETE" && segments.length === 2) {
      return send(res, 200, deleteSign(auth, signId));
    }

    if (method === "POST" && segments[2] === "move") {
      const body = await readBody(req);
      return send(res, 200, reorderSign(auth, signId, body.direction));
    }
  }

  if (method === "GET" && path === "/ai-logs") {
    return send(
      res,
      200,
      getAiLogs(auth, {
        negativeOnly: query.get("negative") === "1",
        feedback: query.get("feedback") ?? undefined,
        status: query.get("status") ?? undefined,
      }),
    );
  }

  if (method === "GET" && path === "/tickets") {
    return send(
      res,
      200,
      getTickets(auth, {
        status: query.get("status") ?? undefined,
        category: query.get("category") ?? undefined,
        search: query.get("search")?.trim() || undefined,
      }),
    );
  }

  if (segments[0] === "tickets" && segments.length === 2 && method === "PATCH") {
    const body = await readBody(req);
    return send(res, 200, {
      ticket: updateTicket(auth, decodeURIComponent(segments[1]), body),
    });
  }

  return send(res, 404, {
    error: { code: "not_found", message: "Rota administrativa não encontrada." },
  });
}

function errorHandler(res, error) {
  if (error instanceof AuthError) {
    return send(res, error.status, {
      error: { code: error.code, message: error.message },
    });
  }
  console.error("[admin] erro inesperado:", error);
  return send(res, 500, {
    error: {
      code: "server_error",
      message: "Nao foi possivel processar a solicitacao. Tente novamente.",
    },
  });
}

/** Plugin Vite que expõe a API administrativa em /api/admin. */
export function adminApiPlugin() {
  return {
    name: "libras-admin-api",
    configureServer(server) {
      server.middlewares.use("/api/admin", async (req, res) => {
        try {
          await handleAdmin(req, res);
        } catch (error) {
          errorHandler(res, error);
        }
      });
    },
  };
}

export { handleAdmin };
