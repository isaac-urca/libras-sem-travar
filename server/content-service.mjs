/**
 * Serviço de conteúdo e progresso do Desafio 7 Dias.
 *
 * Toda query passa pelas views de acesso (`v_*`), que só devolvem linhas
 * quando `ctx` carrega a identidade autenticada — o "RLS" do SQLite.
 * As assinaturas espelham `src/services/libras-service.ts`.
 */
import { randomUUID } from "node:crypto";
import { db, storage } from "./db.mjs";
import { AccessErrors, withAuthContext } from "./security.mjs";
import { toPublicProfile } from "./auth-utils.mjs";
import { getSession } from "./auth-service.mjs";

/* ------------------------------------------------------------------ */
/* Mapeadores (snake_case → camelCase, booleans de 0/1)                */
/* ------------------------------------------------------------------ */

const toBool = (value) => value === 1 || value === true;

function mapMission(row) {
  if (!row) return null;
  return {
    id: row.id,
    dayNumber: Number(row.day_number),
    title: row.title,
    subtitle: row.subtitle ?? "",
    objective: row.objective ?? "",
    estimatedTimeMinutes: Number(row.estimated_time_minutes ?? 5),
    orderIndex: Number(row.order_index),
    isPublished: toBool(row.is_published),
    createdAt: row.created_at,
  };
}

function mapSign(row) {
  return {
    id: row.id,
    missionId: row.mission_id,
    name: row.name,
    videoUrl: row.video_url,
    executionTips: row.execution_tips ?? "",
    linguisticNotes: row.linguistic_notes ?? "",
    orderIndex: Number(row.order_index),
    createdAt: row.created_at,
  };
}

function mapPractice(row) {
  return {
    id: row.id,
    missionId: row.mission_id,
    title: row.title,
    scenarioPrompt: row.scenario_prompt ?? "",
    instruction: row.instruction ?? "",
    orderIndex: Number(row.order_index),
    createdAt: row.created_at,
  };
}

function mapProgress(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    missionId: row.mission_id,
    status: row.status,
    completedAt: row.completed_at ?? null,
    reflectionNotes: row.reflection_notes ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSavedSign(row) {
  return {
    id: row.id,
    userId: row.user_id,
    signId: row.sign_id,
    createdAt: row.created_at,
  };
}

/* ------------------------------------------------------------------ */
/* Identidade                                                          */
/* ------------------------------------------------------------------ */

/**
 * Valida o token e devolve a identidade usada pelo `withAuthContext`.
 * Lança `unauthorized` quando a sessão não existe/expirou.
 */
export function requireAuth(token) {
  const session = getSession(token); // lança AuthError(401) se inválido
  const profile = storage.findProfileById(session.user.id);
  if (!profile) throw AccessErrors.forbidden("Perfil do usuário não encontrado.");
  return { user: { id: session.user.id, role: profile.role } };
}

/* ------------------------------------------------------------------ */
/* Perfis                                                              */
/* ------------------------------------------------------------------ */

/** Perfil do próprio usuário (ou de outro, se quem pede é admin). */
export function getProfile(auth, targetId = auth.user.id) {
  return withAuthContext(db, auth, (conn) => {
    const row = conn
      .prepare("SELECT * FROM v_profiles WHERE id = ?")
      .get(targetId);
    return toPublicProfile(row);
  });
}

/**
 * Atualiza `full_name`, `avatar_url` e `current_day` do próprio usuário.
 * `role` só é aceito para administradores (garantido também pelo trigger).
 */
export function updateProfile(auth, input) {
  if (!input || typeof input !== "object") throw AccessErrors.invalid_payload();

  return withAuthContext(db, auth, (conn) => {
    const current = conn
      .prepare("SELECT * FROM v_profiles_updatable WHERE id = ?")
      .get(auth.user.id);
    if (!current) throw AccessErrors.forbidden("Perfil não encontrado.");

    const fullName =
      input.fullName === undefined ? current.full_name : String(input.fullName).trim();
    const avatarUrl =
      input.avatarUrl === undefined
        ? current.avatar_url
        : input.avatarUrl === null || input.avatarUrl === ""
          ? null
          : String(input.avatarUrl).trim();

    let currentDay = current.current_day;
    if (input.currentDay !== undefined) {
      const parsed = Number(input.currentDay);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > 8) {
        throw AccessErrors.invalid_payload("currentDay deve ser um inteiro entre 0 e 8.");
      }
      currentDay = parsed;
    }

    const role = input.role === undefined ? current.role : String(input.role);
    if (role !== current.role && auth.user.role !== "admin") {
      throw AccessErrors.forbidden("Apenas administradores podem alterar o papel do perfil.");
    }
    if (!["user", "admin"].includes(role)) {
      throw AccessErrors.invalid_payload("role deve ser 'user' ou 'admin'.");
    }

    conn
      .prepare(
        `UPDATE v_profiles_updatable
            SET full_name = ?, avatar_url = ?, current_day = ?, role = ?
          WHERE id = ?`,
      )
      .run(fullName, avatarUrl, currentDay, role, auth.user.id);

    return toPublicProfile(
      conn.prepare("SELECT * FROM v_profiles WHERE id = ?").get(auth.user.id),
    );
  });
}

/* ------------------------------------------------------------------ */
/* Missões                                                             */
/* ------------------------------------------------------------------ */

/**
 * As 7 missões publicadas em ordem de `day_number`, cada uma com o progresso
 * do usuário (`not_started` quando ainda não há registro).
 */
export function getMissionsWithUserProgress(auth) {
  return withAuthContext(db, auth, (conn) => {
    const missions = conn
      .prepare(
        `SELECT * FROM v_missions
          WHERE is_published = 1
          ORDER BY day_number ASC, order_index ASC`,
      )
      .all()
      .map(mapMission);

    const progressRows = conn
      .prepare("SELECT * FROM v_user_mission_progress WHERE user_id = ?")
      .all(auth.user.id)
      .map(mapProgress);

    const byMission = new Map(progressRows.map((row) => [row.missionId, row]));

    return missions.map((mission) => {
      const progress = byMission.get(mission.id) ?? null;
      return {
        ...mission,
        userProgress: progress,
        status: progress?.status ?? "not_started",
        isSaved: false,
      };
    });
  });
}

/** Missão completa: dados + sinais + práticas + progresso do usuário. */
export function getMissionDetails(auth, missionId) {
  if (typeof missionId !== "string" || missionId.length === 0) {
    throw AccessErrors.invalid_payload("Identificador da missão é obrigatório.");
  }

  return withAuthContext(db, auth, (conn) => {
    const missionRow = conn
      .prepare("SELECT * FROM v_missions WHERE id = ?")
      .get(missionId);
    if (!missionRow) throw AccessErrors.not_found("Missão não encontrada.");
    const mission = mapMission(missionRow);

    const signs = conn
      .prepare(
        `SELECT * FROM v_mission_signs
          WHERE mission_id = ?
          ORDER BY order_index ASC`,
      )
      .all(missionId)
      .map(mapSign);

    const practices = conn
      .prepare(
        `SELECT * FROM v_mission_practices
          WHERE mission_id = ?
          ORDER BY order_index ASC`,
      )
      .all(missionId)
      .map(mapPractice);

    const progressRow = conn
      .prepare(
        `SELECT * FROM v_user_mission_progress
          WHERE user_id = ? AND mission_id = ?`,
      )
      .get(auth.user.id, missionId);

    const savedIds = new Set(
      conn
        .prepare("SELECT sign_id FROM v_user_saved_signs WHERE user_id = ?")
        .all(auth.user.id)
        .map((row) => row.sign_id),
    );

    const noteRow = conn
      .prepare("SELECT * FROM v_mission_notes WHERE user_id = ? AND mission_id = ?")
      .get(auth.user.id, missionId);

    return {
      ...mission,
      signs: signs.map((sign) => ({ ...sign, isSaved: savedIds.has(sign.id) })),
      practices,
      note: noteRow?.content ?? null,
      userProgress: progressRow ? mapProgress(progressRow) : null,
      status: progressRow ? progressRow.status : "not_started",
    };
  });
}

/**
 * Marca a missão como concluída (idempotente), guarda a reflexão e avança
 * `profiles.current_day` para o próximo dia ainda não concluído.
 */
export function completeMission(auth, missionId, notes) {
  if (typeof missionId !== "string" || missionId.length === 0) {
    throw AccessErrors.invalid_payload("Identificador da missão é obrigatório.");
  }
  if (notes !== undefined && notes !== null && typeof notes !== "string") {
    throw AccessErrors.invalid_payload("As anotações devem ser texto.");
  }
  const normalizedNotes =
    typeof notes === "string" && notes.trim() ? notes.trim().slice(0, 4000) : null;

  return withAuthContext(db, auth, (conn) => {
    const mission = conn
      .prepare("SELECT * FROM v_missions WHERE id = ? AND is_published = 1")
      .get(missionId);
    if (!mission) throw AccessErrors.not_found("Missão não encontrada.");

    const existing = conn
      .prepare(
        `SELECT * FROM v_user_mission_progress
          WHERE user_id = ? AND mission_id = ?`,
      )
      .get(auth.user.id, missionId);

    const now = new Date().toISOString();

    if (existing) {
      conn
        .prepare(
          `UPDATE v_user_mission_progress_updatable
              SET status = 'completed',
                  completed_at = COALESCE(completed_at, ?),
                  reflection_notes = COALESCE(?, reflection_notes)
            WHERE id = ?`,
        )
        .run(now, normalizedNotes, existing.id);
    } else {
      conn
        .prepare(
          `INSERT INTO v_user_mission_progress_updatable
             (id, user_id, mission_id, status, completed_at, reflection_notes)
           VALUES (?, ?, ?, 'completed', ?, ?)`,
        )
        .run(randomUUID(), auth.user.id, missionId, now, normalizedNotes);
    }

    // Se o aluno escreveu uma nota no bloco "Praticar" e ela ainda não está
    // no caderno, a conclusão também a persiste (sem sobrescrever uma nota
    // editada depois).
    if (normalizedNotes) {
      const hasNote = conn
        .prepare("SELECT id FROM v_mission_notes WHERE user_id = ? AND mission_id = ?")
        .get(auth.user.id, missionId);
      if (!hasNote) {
        conn
          .prepare(
            `INSERT INTO v_mission_notes_updatable (id, user_id, mission_id, content)
             VALUES (?, ?, ?, ?)`,
          )
          .run(randomUUID(), auth.user.id, missionId, normalizedNotes);
      }
    }

    // Avança a jornada: próximo dia após a maior conclusão do usuário.
    const maxCompleted = conn
      .prepare(
        `SELECT MAX(m.day_number) AS day
           FROM v_user_mission_progress p
           JOIN missions m ON m.id = p.mission_id
          WHERE p.user_id = ? AND p.status = 'completed'`,
      )
      .get(auth.user.id);
    const completedCount = conn
      .prepare(
        `SELECT COUNT(*) AS total
           FROM v_user_mission_progress p
          WHERE p.user_id = ? AND p.status = 'completed'`,
      )
      .get(auth.user.id);

    const nextDay = completedCount.total >= 7 ? 8 : Math.min(Number(maxCompleted.day ?? 1) + 1, 7);

    conn
      .prepare("UPDATE v_profiles_updatable SET current_day = ? WHERE id = ?")
      .run(nextDay, auth.user.id);

    const progress = conn
      .prepare(
        `SELECT * FROM v_user_mission_progress
          WHERE user_id = ? AND mission_id = ?`,
      )
      .get(auth.user.id, missionId);

    return {
      progress: mapProgress(progress),
      currentDay: nextDay,
      completedMissions: completedCount.total,
    };
  });
}

/** Registra a prática em andamento (status `in_progress`). */
export function startMission(auth, missionId) {
  if (typeof missionId !== "string" || missionId.length === 0) {
    throw AccessErrors.invalid_payload("Identificador da missão é obrigatório.");
  }

  return withAuthContext(db, auth, (conn) => {
    const mission = conn
      .prepare("SELECT id FROM v_missions WHERE id = ? AND is_published = 1")
      .get(missionId);
    if (!mission) throw AccessErrors.not_found("Missão não encontrada.");

    const existing = conn
      .prepare(
        `SELECT * FROM v_user_mission_progress
          WHERE user_id = ? AND mission_id = ?`,
      )
      .get(auth.user.id, missionId);

    if (!existing) {
      conn
        .prepare(
          `INSERT INTO v_user_mission_progress_updatable
             (id, user_id, mission_id, status)
           VALUES (?, ?, ?, 'in_progress')`,
        )
        .run(randomUUID(), auth.user.id, missionId);
    }

    return mapProgress(
      conn
        .prepare(
          `SELECT * FROM v_user_mission_progress
            WHERE user_id = ? AND mission_id = ?`,
        )
        .get(auth.user.id, missionId),
    );
  });
}

/* ------------------------------------------------------------------ */
/* Sinais salvos (revisão rápida)                                      */
/* ------------------------------------------------------------------ */

/** Adiciona ou remove um sinal da lista de revisão. */
export function toggleSaveSign(auth, signId) {
  if (typeof signId !== "string" || signId.length === 0) {
    throw AccessErrors.invalid_payload("Identificador do sinal é obrigatório.");
  }

  return withAuthContext(db, auth, (conn) => {
    const sign = conn
      .prepare("SELECT id FROM v_mission_signs WHERE id = ?")
      .get(signId);
    if (!sign) throw AccessErrors.not_found("Sinal não encontrado.");

    const existing = conn
      .prepare(
        `SELECT * FROM v_user_saved_signs_updatable
          WHERE user_id = ? AND sign_id = ?`,
      )
      .get(auth.user.id, signId);

    if (existing) {
      conn
        .prepare("DELETE FROM v_user_saved_signs_updatable WHERE id = ?")
        .run(existing.id);
      return { saved: false, signId };
    }

    const row = conn
      .prepare(
        `INSERT INTO v_user_saved_signs_updatable (id, user_id, sign_id)
         VALUES (?, ?, ?)
         RETURNING *`,
      )
      .get(randomUUID(), auth.user.id, signId);

    return { saved: true, signId, record: mapSavedSign(row) };
  });
}

/**
 * Lista os sinais salvos (favoritos) do usuário com contexto da missão.
 */
export function listSavedSigns(auth) {
  return withAuthContext(db, auth, (conn) => {
    const rows = conn
      .prepare(
        `SELECT s.id AS saved_id, s.created_at AS saved_at,
                g.id AS sign_id, g.name, g.video_url, g.execution_tips,
                g.linguistic_notes, g.order_index,
                m.id AS mission_id, m.day_number, m.title AS mission_title
           FROM v_user_saved_signs s
           JOIN mission_signs g ON g.id = s.sign_id
           JOIN missions m ON m.id = g.mission_id
          WHERE s.user_id = ?
          ORDER BY s.created_at DESC`,
      )
      .all(auth.user.id);

    return rows.map((row) => ({
      id: row.saved_id,
      savedAt: row.saved_at,
      sign: {
        id: row.sign_id,
        name: row.name,
        videoUrl: row.video_url,
        executionTips: row.execution_tips ?? "",
        linguisticNotes: row.linguistic_notes ?? "",
        orderIndex: Number(row.order_index),
      },
      mission: {
        id: row.mission_id,
        dayNumber: Number(row.day_number),
        title: row.mission_title,
      },
    }));
  });
}

/** Resumo da jornada usada na tela de progresso. */
export function getProgressSummary(auth) {
  return withAuthContext(db, auth, (conn) => {
    const total = conn
      .prepare("SELECT COUNT(*) AS total FROM v_missions WHERE is_published = 1")
      .get().total;
    const completed = conn
      .prepare(
        `SELECT COUNT(*) AS total FROM v_user_mission_progress
          WHERE user_id = ? AND status = 'completed'`,
      )
      .get(auth.user.id).total;
    const inProgress = conn
      .prepare(
        `SELECT COUNT(*) AS total FROM v_user_mission_progress
          WHERE user_id = ? AND status = 'in_progress'`,
      )
      .get(auth.user.id).total;
    const savedSigns = conn
      .prepare(
        "SELECT COUNT(*) AS total FROM v_user_saved_signs WHERE user_id = ?",
      )
      .get(auth.user.id).total;

    const profile = conn
      .prepare("SELECT * FROM v_profiles WHERE id = ?")
      .get(auth.user.id);

    return {
      totalMissions: Number(total),
      completedMissions: Number(completed),
      inProgressMissions: Number(inProgress),
      savedSigns: Number(savedSigns),
      currentDay: Number(profile?.current_day ?? 1),
    };
  });
}

export { mapMission, mapSign, mapPractice, mapProgress };
