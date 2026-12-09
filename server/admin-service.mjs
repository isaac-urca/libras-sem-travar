/**
 * Serviço da Área Administrativa (SQLite).
 *
 * REGRA CENTRAL: toda função aqui recebe `auth` (identidade resolvida pelo
 * token no servidor) e chama `withAdminContext()`, que aborta com 403 quando
 * `profiles.role !== 'admin'`. Nenhuma permissão é decidida no cliente.
 *
 * Custo de IA: preço estimado configurável por env
 *   AI_COST_PER_1K_TOKENS (USD por 1.000 tokens, padrão 0.0006)
 *
 * As consultas agregadas usam as mesmas tabelas do app (missions +
 * user_mission_progress + ai_messages + feedback_tickets).
 */
import { randomUUID } from "node:crypto";
import { db, storage } from "./db.mjs";
import { AccessErrors, withAuthContext } from "./security.mjs";

const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
const USD_PER_1K_TOKENS = Number(process.env.AI_COST_PER_1K_TOKENS ?? 0.0006);

export const TICKET_CATEGORIES = ["duvida_libras", "problema_video", "sugestao", "outro"];
export const TICKET_STATUSES = ["aberto", "em_analise", "resolvido"];
export const PROFILE_PLANS = ["free", "paid", "pro"];

/* ------------------------------------------------------------------ */
/* Contexto administrativo                                             */
/* ------------------------------------------------------------------ */

/**
 * Igual a `withAuthContext`, mas exige administrador. Lança 403 caso
 * contrário — é a barreira que protege TODA mutação administrativa.
 */
export function withAdminContext(auth, callback) {
  return withAuthContext(db, auth, (conn) => {
    const ctx = conn.prepare("SELECT is_admin FROM temp.ctx").get();
    if (!ctx || ctx.is_admin !== 1) {
      throw AccessErrors.forbidden("Acesso restrito a administradores.");
    }
    return callback(conn);
  });
}

/* ------------------------------------------------------------------ */
/* Mapeadores                                                          */
/* ------------------------------------------------------------------ */

const dayLabel = (day) => `Dia ${String(day).padStart(2, "0")}`;

function progressStatus(currentDay, totalDays) {
  if (currentDay >= totalDays) return "completed";
  if (currentDay <= 1) return "started";
  return "in_progress";
}

function mapAdminProfile(row, totalDays) {
  const currentDay = Math.min(Number(row.current_day ?? 1), totalDays);
  return {
    id: row.id,
    fullName: row.full_name || "Aluno sem nome",
    email: row.email ?? "",
    avatarUrl: row.avatar_url ?? null,
    role: row.role,
    plan: row.plan ?? "free",
    isActive: row.is_active === 1,
    currentDay,
    dayLabel: dayLabel(currentDay),
    progressPercent:
      totalDays === 0 ? 0 : Math.round((Math.max(0, currentDay - 1) / totalDays) * 100),
    progressStatus: progressStatus(currentDay, totalDays),
    lastLoginAt: row.last_login_at ?? null,
    createdAt: row.created_at,
  };
}

function mapTicket(row) {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.full_name || "Aluno sem nome",
    userEmail: row.email ?? "",
    userAvatarUrl: row.avatar_url ?? null,
    category: row.category,
    message: row.message,
    status: row.status,
    adminNotes: row.admin_notes ?? "",
    missionDay: row.mission_day == null ? null : Number(row.mission_day),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAiMessage(row) {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.full_name || "Aluno sem nome",
    userEmail: row.email ?? "",
    missionId: row.mission_id ?? null,
    missionDay: row.mission_day == null ? null : Number(row.mission_day),
    missionTitle: row.mission_title ?? "",
    question: row.question,
    answer: row.answer ?? "",
    tokensUsed: Number(row.tokens_used ?? 0),
    latencyMs: Number(row.latency_ms ?? 0),
    status: row.status ?? "ok",
    feedback: row.feedback ?? null,
    createdAt: row.created_at,
  };
}

/* ------------------------------------------------------------------ */
/* Métricas / visão geral                                              */
/* ------------------------------------------------------------------ */

function totalMissions(conn) {
  return conn.prepare("SELECT COUNT(*) AS total FROM missions WHERE is_published = 1").get()
    .total;
}

export function getAdminOverview(auth) {
  return withAdminContext(auth, (conn) => {
    const totalDays = totalMissions(conn) || 7;

    const totals = conn
      .prepare(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN role = 'user' THEN 1 ELSE 0 END) AS students,
           SUM(CASE WHEN plan <> 'free' THEN 1 ELSE 0 END) AS paying,
           SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS blocked,
           SUM(CASE WHEN created_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')
                     THEN 1 ELSE 0 END) AS last_week_created,
           SUM(CASE WHEN created_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-14 days')
                     AND created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')
                     THEN 1 ELSE 0 END) AS prev_week_created
         FROM profiles`,
      )
      .get();

    const active = conn
      .prepare(
        `SELECT COUNT(DISTINCT user_id) AS active
           FROM user_mission_progress
          WHERE updated_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')`,
      )
      .get().active;

    const funnelRows = conn
      .prepare(
        `SELECT m.day_number AS day, COUNT(p.id) AS total
           FROM missions m
           LEFT JOIN user_mission_progress p
             ON p.mission_id = m.id AND p.status = 'completed'
          WHERE m.is_published = 1
          GROUP BY m.day_number
          ORDER BY m.day_number ASC`,
      )
      .all();

    const funnel = funnelRows.map((row) => ({
      day: Number(row.day),
      label: dayLabel(row.day),
      completed: Number(row.total),
      percent: totals.students === 0 ? 0 : Math.round((row.total / totals.students) * 100),
    }));

    const completedAll = funnel.find((item) => item.day === totalDays)?.completed ?? 0;
    const completionRate =
      totals.students === 0 ? 0 : Math.round((completedAll / totals.students) * 100);

    const ai = conn
      .prepare(
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(tokens_used), 0) AS tokens
           FROM ai_messages`,
      )
      .get();

    const tickets = conn
      .prepare(
        `SELECT SUM(CASE WHEN status = 'aberto' THEN 1 ELSE 0 END) AS open,
                SUM(CASE WHEN status = 'em_analise' THEN 1 ELSE 0 END) AS analyzing,
                COUNT(*) AS total
           FROM feedback_tickets`,
      )
      .get();

    const growth =
      totals.prev_week_created === 0
        ? totals.last_week_created > 0
          ? 100
          : 0
        : Math.round(
            ((totals.last_week_created - totals.prev_week_created) / totals.prev_week_created) *
              100,
          );

    return {
      totalStudents: Number(totals.total ?? 0),
      studentCount: Number(totals.students ?? 0),
      payingStudents: Number(totals.paying ?? 0),
      blockedStudents: Number(totals.blocked ?? 0),
      newLast7Days: Number(totals.last_week_created ?? 0),
      growthPercent: growth,
      activeStudents: Number(active ?? 0),
      completionRate,
      completedAll,
      aiMessages: Number(ai.total ?? 0),
      aiTokens: Number(ai.tokens ?? 0),
      aiEstimatedCost: Number(((Number(ai.tokens) / 1000) * USD_PER_1K_TOKENS).toFixed(2)),
      openTickets: Number(tickets.open ?? 0),
      analyzingTickets: Number(tickets.analyzing ?? 0),
      totalTickets: Number(tickets.total ?? 0),
      funnel,
      totalDays,
    };
  });
}

export function getRecentActivity(auth, limit = 10) {
  return withAdminContext(auth, (conn) => {
    const logged = conn
      .prepare(
        `SELECT id, kind, message, created_at FROM v_admin_activity
          ORDER BY created_at DESC LIMIT ?`,
      )
      .all(limit)
      .map((row) => ({
        id: row.id,
        kind: row.kind,
        message: row.message,
        createdAt: row.created_at,
      }));

    const completions = conn
      .prepare(
        `SELECT p.id, p.completed_at AS created_at, pf.full_name,
                m.day_number, m.title
           FROM user_mission_progress p
           JOIN profiles pf ON pf.id = p.user_id
           JOIN missions m ON m.id = p.mission_id
          WHERE p.status = 'completed'
          ORDER BY p.completed_at DESC
          LIMIT ?`,
      )
      .all(limit)
      .map((row) => ({
        id: `completion-${row.id}`,
        kind: "mission_completed",
        message: `${row.full_name || "Aluno"} concluiu a Missão ${String(row.day_number).padStart(2, "0")} — ${row.title}`,
        createdAt: row.created_at,
      }));

    const tickets = conn
      .prepare(
        `SELECT id, category, created_at FROM v_admin_tickets
          ORDER BY created_at DESC LIMIT ?`,
      )
      .all(limit)
      .map((row) => ({
        id: `ticket-${row.id}`,
        kind: "ticket_created",
        message: `Novo feedback recebido (${row.category.replace(/_/g, " ")})`,
        createdAt: row.created_at,
      }));

    return [...logged, ...completions, ...tickets]
      .filter((item) => Boolean(item.createdAt))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, limit);
  });
}

/* ------------------------------------------------------------------ */
/* Alunos e usuários                                                   */
/* ------------------------------------------------------------------ */

export function listStudents(auth) {
  return withAdminContext(auth, (conn) => {
    const totalDays = totalMissions(conn) || 7;
    const rows = conn
      .prepare(
        `SELECT p.* FROM v_admin_profiles p
          ORDER BY p.created_at DESC`,
      )
      .all();
    const completedByUser = new Map(
      conn
        .prepare(
          `SELECT user_id, COUNT(*) AS total
             FROM user_mission_progress
            WHERE status = 'completed'
            GROUP BY user_id`,
        )
        .all()
        .map((row) => [row.user_id, Number(row.total)]),
    );

    return rows.map((row) => {
      const base = mapAdminProfile(row, totalDays);
      const completed = completedByUser.get(row.id) ?? 0;
      return {
        ...base,
        completedMissions: completed,
        completionPercent:
          totalDays === 0 ? 0 : Math.round((completed / totalDays) * 100),
      };
    });
  });
}

export function getStudentDetails(auth, userId) {
  return withAdminContext(auth, (conn) => {
    const totalDays = totalMissions(conn) || 7;
    const row = conn.prepare("SELECT * FROM v_admin_profiles WHERE id = ?").get(userId);
    if (!row) throw AccessErrors.not_found("Aluno não encontrado.");

    const progress = conn
      .prepare(
        `SELECT p.status, p.completed_at, p.reflection_notes,
                m.day_number, m.title
           FROM user_mission_progress p
           JOIN missions m ON m.id = p.mission_id
          WHERE p.user_id = ?
          ORDER BY m.day_number ASC`,
      )
      .all(userId)
      .map((item) => ({
        dayNumber: Number(item.day_number),
        title: item.title,
        status: item.status,
        completedAt: item.completed_at ?? null,
        reflectionNotes: item.reflection_notes ?? "",
      }));

    const notes = conn
      .prepare(
        `SELECT n.content, n.updated_at, m.day_number
           FROM mission_notes n
           JOIN missions m ON m.id = n.mission_id
          WHERE n.user_id = ? AND n.content <> ''
          ORDER BY m.day_number ASC`,
      )
      .all(userId)
      .map((item) => ({
        dayNumber: Number(item.day_number),
        content: item.content,
        updatedAt: item.updated_at,
      }));

    const conversations = conn
      .prepare(
        `SELECT id, question, answer, feedback, tokens_used, created_at,
                mission_id
           FROM v_admin_ai_messages
          WHERE user_id = ?
          ORDER BY created_at DESC
          LIMIT 30`,
      )
      .all(userId)
      .map(mapAiMessage);

    return {
      student: {
        ...mapAdminProfile(row, totalDays),
        completedMissions: progress.filter((item) => item.status === "completed").length,
      },
      progress,
      notes,
      conversations,
    };
  });
}

/** Valida que o alvo existe e calcula a contagem de administradores. */
function assertTargetExists(conn, userId) {
  const target = conn.prepare("SELECT id, role FROM profiles WHERE id = ?").get(userId);
  if (!target) throw AccessErrors.not_found("Aluno não encontrado.");
  return target;
}

function countAdmins(conn) {
  return conn.prepare("SELECT COUNT(*) AS total FROM profiles WHERE role = 'admin'").get()
    .total;
}

function logActivity(conn, actorId, kind, message) {
  conn
    .prepare(
      `INSERT INTO admin_activity_log (id, actor_id, kind, message) VALUES (?, ?, ?, ?)`,
    )
    .run(randomUUID(), actorId, kind, message);
}

export function setStudentRole(auth, userId, role) {
  if (!["user", "admin"].includes(role)) {
    throw AccessErrors.invalid_payload("role deve ser 'user' ou 'admin'.");
  }
  return withAdminContext(auth, (conn) => {
    const target = assertTargetExists(conn, userId);
    if (target.role === role) return { id: userId, role };
    if (role === "user" && target.role === "admin" && countAdmins(conn) <= 1) {
      throw AccessErrors.forbidden("É necessário manter ao menos um administrador.");
    }
    conn
      .prepare(`UPDATE profiles SET role = ?, updated_at = ${NOW} WHERE id = ?`)
      .run(role, userId);
    logActivity(
      conn,
      auth.user.id,
      "role_changed",
      `Papel de ${target.id} alterado para ${role}`,
    );
    return { id: userId, role };
  });
}

export function setStudentPlan(auth, userId, plan) {
  if (!PROFILE_PLANS.includes(plan)) {
    throw AccessErrors.invalid_payload("Plano inválido.");
  }
  return withAdminContext(auth, (conn) => {
    assertTargetExists(conn, userId);
    conn.prepare(`UPDATE profiles SET plan = ?, updated_at = ${NOW} WHERE id = ?`).run(
      plan,
      userId,
    );
    logActivity(conn, auth.user.id, "plan_changed", `Plano do aluno ${userId} → ${plan}`);
    return { id: userId, plan };
  });
}

export function setStudentActive(auth, userId, isActive) {
  if (typeof isActive !== "boolean") {
    throw AccessErrors.invalid_payload("isActive deve ser true ou false.");
  }
  return withAdminContext(auth, (conn) => {
    const target = assertTargetExists(conn, userId);
    if (!isActive && target.role === "admin" && countAdmins(conn) <= 1) {
      throw AccessErrors.forbidden("Não é possível bloquear o único administrador.");
    }
    conn
      .prepare(`UPDATE profiles SET is_active = ?, updated_at = ${NOW} WHERE id = ?`)
      .run(isActive ? 1 : 0, userId);
    if (!isActive) {
      // Bloqueio derruba todas as sessões do aluno.
      conn.prepare(
        "UPDATE sessions SET revoked_at = datetime('now') WHERE user_id = ? AND revoked_at IS NULL",
      ).run(userId);
    }
    logActivity(
      conn,
      auth.user.id,
      isActive ? "user_unblocked" : "user_blocked",
      `Acesso do aluno ${userId} ${isActive ? "desbloqueado" : "bloqueado"}`,
    );
    return { id: userId, isActive };
  });
}

/** Reset do desafio: apaga progresso, notas e favoritos do aluno. */
export function resetStudentProgress(auth, userId) {
  return withAdminContext(auth, (conn) => {
    assertTargetExists(conn, userId);
    const progress = conn
      .prepare("DELETE FROM user_mission_progress WHERE user_id = ?")
      .run(userId).changes;
    const notes = conn.prepare("DELETE FROM mission_notes WHERE user_id = ?").run(userId)
      .changes;
    const saved = conn.prepare("DELETE FROM user_saved_signs WHERE user_id = ?").run(userId)
      .changes;
    conn
      .prepare(`UPDATE profiles SET current_day = 0, updated_at = ${NOW} WHERE id = ?`)
      .run(userId);
    logActivity(conn, auth.user.id, "progress_reset", `Progresso do aluno ${userId} resetado`);
    return { id: userId, deletedProgress: progress, deletedNotes: notes, deletedSaved: saved };
  });
}

/* ------------------------------------------------------------------ */
/* Gestão de conteúdo (missões e sinais)                               */
/* ------------------------------------------------------------------ */

export function getAdminMissions(auth) {
  return withAdminContext(auth, (conn) => {
    const missions = conn
      .prepare("SELECT * FROM missions ORDER BY day_number ASC")
      .all()
      .map((row) => ({
        id: row.id,
        dayNumber: Number(row.day_number),
        title: row.title,
        subtitle: row.subtitle ?? "",
        objective: row.objective ?? "",
        estimatedTimeMinutes: Number(row.estimated_time_minutes ?? 5),
        orderIndex: Number(row.order_index),
        isPublished: row.is_published === 1,
        createdAt: row.created_at,
      }));

    const signs = conn
      .prepare(
        `SELECT * FROM mission_signs
          ORDER BY mission_id ASC, order_index ASC`,
      )
      .all()
      .map((row) => ({
        id: row.id,
        missionId: row.mission_id,
        name: row.name,
        videoUrl: row.video_url,
        executionTips: row.execution_tips ?? "",
        linguisticNotes: row.linguistic_notes ?? "",
        orderIndex: Number(row.order_index),
        createdAt: row.created_at,
      }));

    const byMission = new Map();
    for (const sign of signs) {
      const list = byMission.get(sign.missionId) ?? [];
      list.push(sign);
      byMission.set(sign.missionId, list);
    }

    return missions.map((mission) => ({
      ...mission,
      signs: byMission.get(mission.id) ?? [],
    }));
  });
}

export function updateMission(auth, missionId, input) {
  return withAdminContext(auth, (conn) => {
    const current = conn.prepare("SELECT * FROM missions WHERE id = ?").get(missionId);
    if (!current) throw AccessErrors.not_found("Missão não encontrada.");

    const title =
      input.title === undefined ? current.title : String(input.title).trim();
    if (!title) throw AccessErrors.invalid_payload("O título da missão é obrigatório.");

    const estimated =
      input.estimatedTimeMinutes === undefined
        ? current.estimated_time_minutes
        : Number(input.estimatedTimeMinutes);
    if (!Number.isInteger(estimated) || estimated <= 0 || estimated > 180) {
      throw AccessErrors.invalid_payload("Tempo estimado deve estar entre 1 e 180 minutos.");
    }

    const isPublished =
      input.isPublished === undefined ? current.is_published : input.isPublished ? 1 : 0;

    conn
      .prepare(
        `UPDATE missions
            SET title = ?, subtitle = ?, objective = ?,
                estimated_time_minutes = ?, is_published = ?
          WHERE id = ?`,
      )
      .run(
        title,
        input.subtitle === undefined ? current.subtitle : String(input.subtitle),
        input.objective === undefined ? current.objective : String(input.objective),
        estimated,
        isPublished,
        missionId,
      );

    logActivity(
      conn,
      auth.user.id,
      "mission_updated",
      `Missão ${String(current.day_number).padStart(2, "0")} atualizada`,
    );

    const row = conn.prepare("SELECT * FROM missions WHERE id = ?").get(missionId);
    return {
      id: row.id,
      dayNumber: Number(row.day_number),
      title: row.title,
      subtitle: row.subtitle ?? "",
      objective: row.objective ?? "",
      estimatedTimeMinutes: Number(row.estimated_time_minutes),
      orderIndex: Number(row.order_index),
      isPublished: row.is_published === 1,
      createdAt: row.created_at,
    };
  });
}

function normalizeSignInput(input, current = null) {
  const name = input.name === undefined ? current?.name : String(input.name).trim();
  if (!name) throw AccessErrors.invalid_payload("O nome do sinal é obrigatório.");

  const videoUrl =
    input.videoUrl === undefined ? current?.video_url : String(input.videoUrl).trim();
  if (!videoUrl) throw AccessErrors.invalid_payload("A URL do vídeo é obrigatória.");

  return {
    name,
    videoUrl,
    executionTips:
      input.executionTips === undefined
        ? (current?.execution_tips ?? "")
        : String(input.executionTips),
    linguisticNotes:
      input.linguisticNotes === undefined
        ? (current?.linguistic_notes ?? "")
        : String(input.linguisticNotes),
  };
}

export function createSign(auth, missionId, input) {
  return withAdminContext(auth, (conn) => {
    const mission = conn.prepare("SELECT id FROM missions WHERE id = ?").get(missionId);
    if (!mission) throw AccessErrors.not_found("Missão não encontrada.");

    const data = normalizeSignInput(input);
    const nextOrder =
      conn
        .prepare("SELECT COALESCE(MAX(order_index), 0) + 1 AS next FROM mission_signs WHERE mission_id = ?")
        .get(missionId).next;

    const id = randomUUID();
    conn
      .prepare(
        `INSERT INTO mission_signs
           (id, mission_id, name, video_url, execution_tips, linguistic_notes, order_index)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, missionId, data.name, data.videoUrl, data.executionTips, data.linguisticNotes, nextOrder);

    logActivity(conn, auth.user.id, "sign_created", `Novo sinal cadastrado: ${data.name}`);
    return conn.prepare("SELECT * FROM mission_signs WHERE id = ?").get(id);
  });
}

export function updateSign(auth, signId, input) {
  return withAdminContext(auth, (conn) => {
    const current = conn.prepare("SELECT * FROM mission_signs WHERE id = ?").get(signId);
    if (!current) throw AccessErrors.not_found("Sinal não encontrado.");

    const data = normalizeSignInput(input, current);
    conn
      .prepare(
        `UPDATE mission_signs
            SET name = ?, video_url = ?, execution_tips = ?, linguistic_notes = ?
          WHERE id = ?`,
      )
      .run(data.name, data.videoUrl, data.executionTips, data.linguisticNotes, signId);

    logActivity(conn, auth.user.id, "sign_updated", `Sinal atualizado: ${data.name}`);
    return conn.prepare("SELECT * FROM mission_signs WHERE id = ?").get(signId);
  });
}

export function deleteSign(auth, signId) {
  return withAdminContext(auth, (conn) => {
    const current = conn.prepare("SELECT * FROM mission_signs WHERE id = ?").get(signId);
    if (!current) throw AccessErrors.not_found("Sinal não encontrado.");
    conn.prepare("DELETE FROM mission_signs WHERE id = ?").run(signId);
    logActivity(conn, auth.user.id, "sign_deleted", `Sinal removido: ${current.name}`);
    return { id: signId, deleted: true };
  });
}

/** Reordena os sinais da missão (move up/down). */
export function reorderSign(auth, signId, direction) {
  if (!["up", "down"].includes(direction)) {
    throw AccessErrors.invalid_payload("direction deve ser 'up' ou 'down'.");
  }
  return withAdminContext(auth, (conn) => {
    const current = conn.prepare("SELECT * FROM mission_signs WHERE id = ?").get(signId);
    if (!current) throw AccessErrors.not_found("Sinal não encontrado.");

    const neighbour = conn
      .prepare(
        `SELECT * FROM mission_signs
          WHERE mission_id = ?
            AND order_index ${direction === "up" ? "<" : ">"} ?
          ORDER BY order_index ${direction === "up" ? "DESC" : "ASC"}
          LIMIT 1`,
      )
      .get(current.mission_id, current.order_index);

    if (!neighbour) return { moved: false };

    // Troca via índice temporário para não violar UNIQUE (mission, order).
    const temp = -Math.abs(current.order_index) - 1000;
    conn.prepare("UPDATE mission_signs SET order_index = ? WHERE id = ?").run(temp, signId);
    conn
      .prepare("UPDATE mission_signs SET order_index = ? WHERE id = ?")
      .run(current.order_index, neighbour.id);
    conn
      .prepare("UPDATE mission_signs SET order_index = ? WHERE id = ?")
      .run(neighbour.order_index, signId);
    return { moved: true };
  });
}

/* ------------------------------------------------------------------ */
/* Logs de IA                                                          */
/* ------------------------------------------------------------------ */

export function getAiLogs(auth, filters = {}) {
  return withAdminContext(auth, (conn) => {
    const where = [];
    const params = [];
    if (filters.feedback === "up" || filters.feedback === "down") {
      where.push("feedback = ?");
      params.push(filters.feedback);
    }
    if (filters.negativeOnly) where.push("(feedback = 'down' OR status = 'error')");
    if (filters.status === "error" || filters.status === "ok") {
      where.push("status = ?");
      params.push(filters.status);
    }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const messages = conn
      .prepare(
        `SELECT * FROM v_admin_ai_messages ${whereSql}
          ORDER BY created_at DESC
          LIMIT 200`,
      )
      .all(...params)
      .map(mapAiMessage);

    const stats = conn
      .prepare(
        `SELECT
           SUM(CASE WHEN created_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 day')
                     THEN 1 ELSE 0 END) AS last_24h,
           SUM(CASE WHEN created_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')
                     THEN 1 ELSE 0 END) AS last_7d,
           COUNT(*) AS total,
           SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) AS errors,
           COALESCE(AVG(CASE WHEN status = 'ok' THEN latency_ms END), 0) AS avg_latency,
           COALESCE(SUM(tokens_used), 0) AS tokens,
           SUM(CASE WHEN feedback = 'down' THEN 1 ELSE 0 END) AS negative,
           SUM(CASE WHEN feedback = 'up' THEN 1 ELSE 0 END) AS positive
         FROM ai_messages`,
      )
      .get();

    const total = Number(stats.total ?? 0);
    return {
      messages,
      stats: {
        last24h: Number(stats.last_24h ?? 0),
        last7d: Number(stats.last_7d ?? 0),
        total,
        errorRate: total === 0 ? 0 : Math.round((Number(stats.errors ?? 0) / total) * 1000) / 10,
        avgLatencyMs: Math.round(Number(stats.avg_latency ?? 0)),
        tokens: Number(stats.tokens ?? 0),
        estimatedCost: Number(((Number(stats.tokens ?? 0) / 1000) * USD_PER_1K_TOKENS).toFixed(2)),
        negativeFeedback: Number(stats.negative ?? 0),
        positiveFeedback: Number(stats.positive ?? 0),
      },
    };
  });
}

/* ------------------------------------------------------------------ */
/* Suporte / feedback                                                  */
/* ------------------------------------------------------------------ */

export function getTickets(auth, filters = {}) {
  return withAdminContext(auth, (conn) => {
    const where = [];
    const params = [];
    if (filters.status && TICKET_STATUSES.includes(filters.status)) {
      where.push("status = ?");
      params.push(filters.status);
    }
    if (filters.category && TICKET_CATEGORIES.includes(filters.category)) {
      where.push("category = ?");
      params.push(filters.category);
    }
    if (filters.search) {
      where.push("(message LIKE ? OR full_name LIKE ? OR email LIKE ?)");
      const term = `%${filters.search}%`;
      params.push(term, term, term);
    }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const tickets = conn
      .prepare(
        `SELECT * FROM v_admin_tickets ${whereSql}
          ORDER BY CASE status WHEN 'aberto' THEN 0 WHEN 'em_analise' THEN 1 ELSE 2 END,
                   created_at DESC`,
      )
      .all(...params)
      .map(mapTicket);

    const counts = conn
      .prepare(
        `SELECT SUM(CASE WHEN status = 'aberto' THEN 1 ELSE 0 END) AS open,
                SUM(CASE WHEN status = 'em_analise' THEN 1 ELSE 0 END) AS analyzing,
                SUM(CASE WHEN status = 'resolvido' THEN 1 ELSE 0 END) AS resolved
           FROM feedback_tickets`,
      )
      .get();

    return {
      tickets,
      counts: {
        aberto: Number(counts.open ?? 0),
        em_analise: Number(counts.analyzing ?? 0),
        resolvido: Number(counts.resolved ?? 0),
      },
    };
  });
}

export function updateTicket(auth, ticketId, input) {
  return withAdminContext(auth, (conn) => {
    const current = conn.prepare("SELECT * FROM feedback_tickets WHERE id = ?").get(ticketId);
    if (!current) throw AccessErrors.not_found("Chamado não encontrado.");

    const status = input.status ?? current.status;
    if (!TICKET_STATUSES.includes(status)) {
      throw AccessErrors.invalid_payload("Status inválido.");
    }
    const adminNotes =
      input.adminNotes === undefined ? current.admin_notes : String(input.adminNotes);

    conn
      .prepare(
        `UPDATE feedback_tickets
            SET status = ?, admin_notes = ?, updated_at = ${NOW}
          WHERE id = ?`,
      )
      .run(status, adminNotes, ticketId);

    logActivity(conn, auth.user.id, "ticket_updated", `Chamado ${ticketId} → ${status}`);
    return mapTicket(
      conn.prepare("SELECT * FROM v_admin_tickets WHERE id = ?").get(ticketId),
    );
  });
}

/* ------------------------------------------------------------------ */
/* Lado do aluno: envio de feedback (usado pelo app)                   */
/* ------------------------------------------------------------------ */

/** Cria um ticket em nome do próprio aluno autenticado. */
export function createTicket(auth, input) {
  if (!input || typeof input !== "object") throw AccessErrors.invalid_payload();
  const message = String(input.message ?? "").trim();
  if (message.length < 5) {
    throw AccessErrors.invalid_payload("Descreva seu feedback com pelo menos 5 caracteres.");
  }
  const category = TICKET_CATEGORIES.includes(input.category) ? input.category : "outro";
  const missionDay =
    Number.isInteger(Number(input.missionDay)) && Number(input.missionDay) > 0
      ? Number(input.missionDay)
      : null;

  return withAuthContext(db, auth, (conn) => {
    const id = randomUUID();
    conn
      .prepare(
        `INSERT INTO feedback_tickets (id, user_id, category, message, mission_day)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(id, auth.user.id, category, message, missionDay);
    return {
      id,
      userId: auth.user.id,
      category,
      message,
      status: "aberto",
      missionDay,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Helpers para o próprio app (sem admin)                               */
/* ------------------------------------------------------------------ */

/** Lista os tickets do próprio aluno (Central de Suporte do app). */
export function listOwnTickets(auth) {
  return withAuthContext(db, auth, (conn) => {
    return conn
      .prepare(
        `SELECT id, category, message, status, mission_day, admin_notes,
                created_at, updated_at
           FROM feedback_tickets
          WHERE user_id = ?
          ORDER BY created_at DESC`,
      )
      .all(auth.user.id)
      .map((row) => ({
        id: row.id,
        category: row.category,
        message: row.message,
        status: row.status,
        missionDay: row.mission_day,
        adminNotes: row.admin_notes ?? "",
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));
  });
}
