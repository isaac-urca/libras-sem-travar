/**
 * Schema da Área Administrativa — SQLite (node:sqlite).
 *
 * Este módulo é executado pelo `db.mjs` depois do schema pedagógico
 * (schema.mjs), então já pode referenciar `profiles`, `missions` e
 * `mission_signs` com FK válida.
 *
 * Tabelas adicionadas (apenas complementos — nada existente é recriado):
 *   profiles.plan              Plano do aluno ('free' | 'paid' | 'pro')
 *   profiles.is_active         Bloqueio administrativo da conta (0/1)
 *   feedback_tickets           Central de chamados/feedback dos alunos
 *   ai_conversations           Conversas entre aluno e Tutor IA
 *   ai_messages                Log de requisições/respostas/respostas da IA
 *   admin_activity_log         Feed de atividades recentes do painel
 *   support_message            Correio interno de mensagens de suporte
 *
 * Todas as escritas administrativas passam por `withAdminContext()`
 * (admin-service.mjs), que valida `profiles.role = 'admin'` no backend.
 */
import { DatabaseSync } from "node:sqlite";

/** Executa o schema completo de conteúdo + admin em uma conexão. */
export function applyAdminSchema(connection) {
  ensureProfileColumns(connection);
  connection.exec(ADMIN_SCHEMA_SQL);
  connection.exec(ADMIN_TRIGGERS_SQL);
}

/** Altera `profiles` de forma idempotente (ALTER TABLE não aceita IF NOT EXISTS). */
function ensureProfileColumns(connection) {
  const columns = connection
    .prepare("PRAGMA table_info(profiles)")
    .all()
    .map((row) => row.name);

  if (!columns.includes("plan")) {
    connection.exec(
      "ALTER TABLE profiles ADD COLUMN plan TEXT NOT NULL DEFAULT 'free';",
    );
  }
  if (!columns.includes("is_active")) {
    connection.exec(
      "ALTER TABLE profiles ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;",
    );
  }
  connection.exec(
    "CREATE INDEX IF NOT EXISTS idx_profiles_plan ON profiles (plan);",
  );
}

export const ADMIN_SCHEMA_SQL = `
  /* ---------- 1. Central de suporte / feedback ---------------------- */
  CREATE TABLE IF NOT EXISTS feedback_tickets (
    id          TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL
                REFERENCES profiles (id) ON DELETE CASCADE,
    category    TEXT NOT NULL DEFAULT 'outro'
                CHECK (category IN ('duvida_libras', 'problema_video', 'sugestao', 'outro')),
    message     TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'aberto'
                CHECK (status IN ('aberto', 'em_analise', 'resolvido')),
    admin_notes TEXT,
    /* Dia da missão em que o feedback foi enviado (contexto). */
    mission_day INTEGER,
    created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_tickets_status ON feedback_tickets (status, created_at);
  CREATE INDEX IF NOT EXISTS idx_tickets_user ON feedback_tickets (user_id);

  /* ---------- 2. Tutor IA: conversas e mensagens -------------------- */
  CREATE TABLE IF NOT EXISTS ai_conversations (
    id           TEXT PRIMARY KEY,
    user_id      TEXT NOT NULL
                 REFERENCES profiles (id) ON DELETE CASCADE,
    mission_id   TEXT
                 REFERENCES missions (id) ON DELETE SET NULL,
    title        TEXT NOT NULL DEFAULT 'Conversa',
    created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_ai_conv_user ON ai_conversations (user_id);

  CREATE TABLE IF NOT EXISTS ai_messages (
    id               TEXT PRIMARY KEY,
    conversation_id  TEXT NOT NULL
                     REFERENCES ai_conversations (id) ON DELETE CASCADE,
    user_id          TEXT NOT NULL
                     REFERENCES profiles (id) ON DELETE CASCADE,
    mission_id       TEXT
                     REFERENCES missions (id) ON DELETE SET NULL,
    question         TEXT NOT NULL,
    answer           TEXT NOT NULL DEFAULT '',
    tokens_used      INTEGER NOT NULL DEFAULT 0,
    latency_ms       INTEGER NOT NULL DEFAULT 0,
    status           TEXT NOT NULL DEFAULT 'ok'
                     CHECK (status IN ('ok', 'error')),
    feedback         TEXT CHECK (feedback IN ('up', 'down') OR feedback IS NULL),
    created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_ai_msg_created ON ai_messages (created_at);
  CREATE INDEX IF NOT EXISTS idx_ai_msg_user ON ai_messages (user_id);
  CREATE INDEX IF NOT EXISTS idx_ai_msg_feedback ON ai_messages (feedback);

  /* ---------- 3. Feed de atividades do painel ----------------------- */
  CREATE TABLE IF NOT EXISTS admin_activity_log (
    id          TEXT PRIMARY KEY,
    actor_id    TEXT
                REFERENCES profiles (id) ON DELETE SET NULL,
    kind        TEXT NOT NULL,
    message     TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_admin_log_created ON admin_activity_log (created_at);

  /* ---------- 4. Schema auxiliar do admin --------------------------- */
  /* Mantido fora das views: garante que o arquivo já tenha as colunas
     extras de profiles quando for aberto por outra conexão. */
  CREATE TEMP TABLE IF NOT EXISTS support_ctx (
    user_id          TEXT,
    is_admin         INTEGER NOT NULL DEFAULT 0,
    is_authenticated INTEGER NOT NULL DEFAULT 0
  );
`;

export const ADMIN_TRIGGERS_SQL = `
  CREATE TRIGGER IF NOT EXISTS trg_tickets_updated_at
  AFTER UPDATE ON feedback_tickets
  FOR EACH ROW
  BEGIN
    UPDATE feedback_tickets
       SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = NEW.id;
  END;

  CREATE TRIGGER IF NOT EXISTS trg_ai_conv_updated_at
  AFTER UPDATE ON ai_conversations
  FOR EACH ROW
  BEGIN
    UPDATE ai_conversations
       SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = NEW.id;
  END;
`;

/**
 * Views de leitura administrativa (todas exigem `ctx.is_admin = 1`).
 * O `ctx` é o mesmo da schema.mjs, preenchido por `withAdminContext`.
 */
export const ADMIN_VIEWS_SQL = `
  CREATE TEMP VIEW IF NOT EXISTS v_admin_profiles AS
    SELECT p.id, p.full_name, p.avatar_url, p.role, p.current_day, p.plan,
           p.is_active, p.created_at, p.updated_at,
           u.email, u.provider,
           (SELECT MAX(s.created_at) FROM sessions s
             WHERE s.user_id = p.id AND s.revoked_at IS NULL) AS last_login_at
      FROM profiles p
      JOIN users u ON u.id = p.id, temp.ctx c
     WHERE c.is_authenticated = 1 AND c.is_admin = 1;

  CREATE TEMP VIEW IF NOT EXISTS v_admin_tickets AS
    SELECT t.id, t.user_id, t.category, t.message, t.status, t.admin_notes,
           t.mission_day, t.created_at, t.updated_at,
           p.full_name, p.avatar_url, u.email
      FROM feedback_tickets t
      JOIN profiles p ON p.id = t.user_id
      JOIN users u ON u.id = t.user_id, temp.ctx c
     WHERE c.is_authenticated = 1 AND c.is_admin = 1;

  CREATE TEMP VIEW IF NOT EXISTS v_admin_ai_messages AS
    SELECT m.id, m.conversation_id, m.user_id, m.mission_id, m.question,
           m.answer, m.tokens_used, m.latency_ms, m.status, m.feedback,
           m.created_at,
           p.full_name, u.email,
           ms.day_number AS mission_day, ms.title AS mission_title
      FROM ai_messages m
      JOIN profiles p ON p.id = m.user_id
      JOIN users u ON u.id = m.user_id
      LEFT JOIN missions ms ON ms.id = m.mission_id, temp.ctx c
     WHERE c.is_authenticated = 1 AND c.is_admin = 1;

  CREATE TEMP VIEW IF NOT EXISTS v_admin_activity AS
    SELECT a.id, a.actor_id, a.kind, a.message, a.created_at,
           p.full_name AS actor_name
      FROM admin_activity_log a
      LEFT JOIN profiles p ON p.id = a.actor_id, temp.ctx c
     WHERE c.is_authenticated = 1 AND c.is_admin = 1;
`;

/** Cria o schema de admin num banco em memória (para testes). */
export function createAdminDatabase(location = ":memory:") {
  const connection = new DatabaseSync(location);
  connection.exec("PRAGMA foreign_keys = ON;");
  applyAdminSchema(connection);
  connection.exec(ADMIN_VIEWS_SQL);
  return connection;
}
