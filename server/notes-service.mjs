/**
 * Notas pessoais do aluno por missão — CRUD no SQLite.
 *
 * Uma linha por par (user_id, mission_id) em `mission_notes`: o bloco de notas
 * do Momento "Praticar" é um caderno único por dia, que o aluno cria, lê,
 * atualiza e exclui à vontade, sem perder o vínculo com a missão.
 *
 * As regras de acesso seguem o mesmo desenho do restante do domínio:
 * todas as queries passam pelas views `v_*`, que só devolvem/escrevem linhas
 * quando `ctx` carrega a identidade autenticada (o "RLS" do SQLite). O client
 * nunca informa o user_id — ele vem do token validado em `requireAuth`.
 */
import { randomUUID } from "node:crypto";
import { db } from "./db.mjs";
import { AccessErrors, withAuthContext } from "./security.mjs";

const MAX_NOTE_LENGTH = 4000;

function mapNote(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    missionId: row.mission_id,
    content: row.content ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Normaliza e valida o texto da nota (string, até 4000 caracteres). */
function normalizeContent(content) {
  if (content === undefined || content === null) return "";
  if (typeof content !== "string") {
    throw AccessErrors.invalid_payload("A anotação deve ser um texto.");
  }
  if (content.length > MAX_NOTE_LENGTH) {
    throw AccessErrors.invalid_payload(
      `A anotação pode ter no máximo ${MAX_NOTE_LENGTH} caracteres.`,
    );
  }
  return content.trim();
}

function requireMissionId(missionId) {
  if (typeof missionId !== "string" || missionId.length === 0) {
    throw AccessErrors.invalid_payload("Identificador da missão é obrigatório.");
  }
  return missionId;
}

/** Garante que a missão existe e está publicada para o aluno. */
function assertMissionExists(conn, missionId) {
  const mission = conn
    .prepare("SELECT id FROM v_missions WHERE id = ? AND is_published = 1")
    .get(missionId);
  if (!mission) throw AccessErrors.not_found("Missão não encontrada.");
}

/** Notas do usuário separadas por missão (`missionId → content`). */
export function listMissionNotes(auth) {
  return withAuthContext(db, auth, (conn) => {
    const rows = conn
      .prepare("SELECT * FROM v_mission_notes WHERE user_id = ? ORDER BY updated_at DESC")
      .all(auth.user.id);
    return rows.map(mapNote);
  });
}

/** A nota do aluno para uma missão (ou `null` quando ainda não existe). */
export function getMissionNote(auth, missionId) {
  requireMissionId(missionId);
  return withAuthContext(db, auth, (conn) => {
    assertMissionExists(conn, missionId);
    const row = conn
      .prepare("SELECT * FROM v_mission_notes WHERE user_id = ? AND mission_id = ?")
      .get(auth.user.id, missionId);
    return mapNote(row);
  });
}

/**
 * Salva a nota da missão (upsert). Texto vazio remove a nota, como um "limpar"
 * natural do bloco de notas.
 */
export function saveMissionNote(auth, missionId, content) {
  requireMissionId(missionId);
  const normalized = normalizeContent(content);

  return withAuthContext(db, auth, (conn) => {
    assertMissionExists(conn, missionId);

    const existing = conn
      .prepare("SELECT * FROM v_mission_notes_updatable WHERE user_id = ? AND mission_id = ?")
      .get(auth.user.id, missionId);

    if (!normalized) {
      if (existing) {
        conn.prepare("DELETE FROM v_mission_notes_updatable WHERE id = ?").run(existing.id);
      }
      return { note: null, deleted: Boolean(existing) };
    }

    if (existing) {
      conn
        .prepare("UPDATE v_mission_notes_updatable SET content = ? WHERE id = ?")
        .run(normalized, existing.id);
    } else {
      conn
        .prepare(
          `INSERT INTO v_mission_notes_updatable (id, user_id, mission_id, content)
           VALUES (?, ?, ?, ?)`,
        )
        .run(randomUUID(), auth.user.id, missionId, normalized);
    }

    const row = conn
      .prepare("SELECT * FROM v_mission_notes WHERE user_id = ? AND mission_id = ?")
      .get(auth.user.id, missionId);

    return { note: mapNote(row), deleted: false };
  });
}

/** Exclui a nota da missão (idempotente). */
export function deleteMissionNote(auth, missionId) {
  requireMissionId(missionId);
  return withAuthContext(db, auth, (conn) => {
    const existing = conn
      .prepare("SELECT id FROM v_mission_notes_updatable WHERE user_id = ? AND mission_id = ?")
      .get(auth.user.id, missionId);
    if (existing) {
      conn.prepare("DELETE FROM v_mission_notes_updatable WHERE id = ?").run(existing.id);
    }
    return { deleted: Boolean(existing), missionId };
  });
}
