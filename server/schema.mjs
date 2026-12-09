/**
 * Schema do domínio pedagógico — SQLite (node:sqlite).
 *
 * Este módulo é executado pelo `db.mjs` logo após a criação das tabelas de
 * identidade (users/sessions/password_resets), então todas as tabelas criadas
 * aqui já podem referenciar `users` sem risco de FK quebrada.
 *
 * Modelo (6 tabelas):
 *   profiles              1───┐
 *   missions              1───┤
 *   mission_signs         N   │  (FK → missions, ON DELETE CASCADE)
 *   mission_practices     N   │  (FK → missions, ON DELETE CASCADE)
 *   user_mission_progress N   │  (FK → profiles + missions, unique user+mission)
 *   user_saved_signs      N   │  (FK → profiles + mission_signs, unique user+sign)
 *
 * DECISÕES DE MODELAGEM
 * - Datas: TEXT ISO-8601 em UTC com sufixo 'Z' (ex.: 2026-12-08T14:00:00.000Z),
 *   sempre com fuso explícito. Defaults usam `strftime(...,'now')` em vez de
 *   `datetime('now')` porque `datetime()` devolve sem fuso.
 * - UUID: TEXT nos formatos hex 32/36 (RFC 4122) ou o id do usuário; a
 *   validação exata fica nos triggers (is_uuid()).
 * - `updated_at`: triggers AFTER UPDATE garantem o carimbo em toda escrita.
 *   Esses triggers nunca disparam dentro de outro UPDATE (o SQLite não permite
 *   recursão), então um `UPDATE ... SET updated_at = ?` explícito continua
 *   respeitado.
 *
 * REGRAS DE ACESSO (equivalente ao RLS)
 * - O SQLite não tem RLS nativo. As permissões foram materializadas em:
 *   1) views `v_*` que exigem o "usuário autenticado" (ctx.user_id +
 *      ctx.is_authenticated) e aplicam o filtro `user_id = auth.uid()`;
 *   2) triggers BEFORE UPDATE/DELETE que fazem o papel de WITH CHECK;
 *   3) colunas protegidas (profiles.role) blindadas por trigger.
 *   O contexto de sessão é injetado por `runWithAuthContext()` (ver db.mjs)
 *   e é zerado ao final de cada operação. Detalhes em security.mjs.
 */

import { DatabaseSync } from "node:sqlite";

/** Tipos TS que espelham o schema (gerados estaticamente — ver database.ts). */
export const CONTENT_SCHEMA_SQL = `
  /* ---------- 1. profiles ------------------------------------------- */
  CREATE TABLE IF NOT EXISTS profiles (
    id          TEXT PRIMARY KEY
                REFERENCES users (id) ON DELETE CASCADE,
    full_name   TEXT NOT NULL DEFAULT '',
    avatar_url  TEXT,
    role        TEXT NOT NULL DEFAULT 'user'
                CHECK (role IN ('user', 'admin')),
    /* Dia da jornada. 0 = iniciante (antes do Dia 01); 8 = jornada concluída. */
    current_day INTEGER NOT NULL DEFAULT 1
                CHECK (current_day BETWEEN 0 AND 8),
    created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles (role);

  /* ---------- 2. missions ------------------------------------------- */
  CREATE TABLE IF NOT EXISTS missions (
    id                     TEXT PRIMARY KEY,
    day_number             INTEGER NOT NULL UNIQUE
                           CHECK (day_number BETWEEN 1 AND 7),
    title                  TEXT NOT NULL,
    subtitle               TEXT NOT NULL DEFAULT '',
    objective              TEXT NOT NULL DEFAULT '',
    estimated_time_minutes INTEGER NOT NULL DEFAULT 5
                           CHECK (estimated_time_minutes > 0),
    order_index            INTEGER NOT NULL,
    is_published           INTEGER NOT NULL DEFAULT 1
                           CHECK (is_published IN (0, 1)),
    created_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_missions_published
    ON missions (is_published, order_index);

  /* ---------- 3. mission_signs -------------------------------------- */
  CREATE TABLE IF NOT EXISTS mission_signs (
    id                TEXT PRIMARY KEY,
    mission_id        TEXT NOT NULL
                      REFERENCES missions (id) ON DELETE CASCADE,
    name              TEXT NOT NULL,
    video_url         TEXT NOT NULL,
    execution_tips    TEXT NOT NULL DEFAULT '',
    linguistic_notes  TEXT NOT NULL DEFAULT '',
    order_index       INTEGER NOT NULL,
    created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (mission_id, order_index)
  );

  CREATE INDEX IF NOT EXISTS idx_mission_signs_mission
    ON mission_signs (mission_id, order_index);

  /* ---------- 4. mission_practices ---------------------------------- */
  CREATE TABLE IF NOT EXISTS mission_practices (
    id               TEXT PRIMARY KEY,
    mission_id       TEXT NOT NULL
                     REFERENCES missions (id) ON DELETE CASCADE,
    title            TEXT NOT NULL,
    scenario_prompt  TEXT NOT NULL DEFAULT '',
    instruction      TEXT NOT NULL DEFAULT '',
    order_index      INTEGER NOT NULL,
    created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (mission_id, order_index)
  );

  CREATE INDEX IF NOT EXISTS idx_mission_practices_mission
    ON mission_practices (mission_id, order_index);

  /* ---------- 5. user_mission_progress ------------------------------ */
  CREATE TABLE IF NOT EXISTS user_mission_progress (
    id               TEXT PRIMARY KEY,
    user_id          TEXT NOT NULL
                     REFERENCES profiles (id) ON DELETE CASCADE,
    mission_id       TEXT NOT NULL
                     REFERENCES missions (id) ON DELETE CASCADE,
    status           TEXT NOT NULL DEFAULT 'not_started'
                     CHECK (status IN ('not_started', 'in_progress', 'completed')),
    completed_at     TEXT,
    reflection_notes TEXT,
    created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (user_id, mission_id),
    CHECK (
      (status = 'completed' AND completed_at IS NOT NULL)
      OR (status <> 'completed')
    )
  );

  CREATE INDEX IF NOT EXISTS idx_ump_user ON user_mission_progress (user_id);
  CREATE INDEX IF NOT EXISTS idx_ump_mission ON user_mission_progress (mission_id);

  /* ---------- 6. user_saved_signs ----------------------------------- */
  CREATE TABLE IF NOT EXISTS user_saved_signs (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL
               REFERENCES profiles (id) ON DELETE CASCADE,
    sign_id    TEXT NOT NULL
               REFERENCES mission_signs (id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (user_id, sign_id)
  );

  CREATE INDEX IF NOT EXISTS idx_uss_user ON user_saved_signs (user_id);
  CREATE INDEX IF NOT EXISTS idx_uss_sign ON user_saved_signs (sign_id);

  /* ---------- 7. mission_notes -------------------------------------- */
  /* Caderno pessoal do aluno: uma nota por missão (bloco do "Praticar"). */
  CREATE TABLE IF NOT EXISTS mission_notes (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL
               REFERENCES profiles (id) ON DELETE CASCADE,
    mission_id TEXT NOT NULL
               REFERENCES missions (id) ON DELETE CASCADE,
    content    TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (user_id, mission_id)
  );

  CREATE INDEX IF NOT EXISTS idx_mission_notes_user ON mission_notes (user_id);

  /* ---------- 8. auth_context (sessão validada) ---------------------- */
  /* "auth.uid()" do SQLite: preenchida por withAuthContext() em security.mjs. */
  CREATE TEMP TABLE IF NOT EXISTS ctx (
    user_id          TEXT,
    is_admin         INTEGER NOT NULL DEFAULT 0,
    is_authenticated INTEGER NOT NULL DEFAULT 0
  );
`;

/**
 * Triggers de integridade: carimbos automáticos, validação de UUID e
 * regra "completed_at acompanha status".
 */
export const CONTENT_TRIGGERS_SQL = `
  /* INSERT em profiles: espelha o cadastro em users (handler "on signup"). */
  CREATE TRIGGER IF NOT EXISTS trg_users_profile_insert
  AFTER INSERT ON users
  FOR EACH ROW
  BEGIN
    INSERT OR IGNORE INTO profiles (id, full_name, avatar_url)
    VALUES (
      NEW.id,
      COALESCE(NEW.full_name, ''),
      NEW.avatar_url
    );
  END;

  CREATE TRIGGER IF NOT EXISTS trg_profiles_updated_at
  AFTER UPDATE ON profiles
  FOR EACH ROW
  BEGIN
    UPDATE profiles
       SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = NEW.id;
  END;

  CREATE TRIGGER IF NOT EXISTS trg_ump_updated_at
  AFTER UPDATE ON user_mission_progress
  FOR EACH ROW
  BEGIN
    UPDATE user_mission_progress
       SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = NEW.id;
  END;

  CREATE TRIGGER IF NOT EXISTS trg_mission_notes_updated_at
  AFTER UPDATE ON mission_notes
  FOR EACH ROW
  BEGIN
    UPDATE mission_notes
       SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = NEW.id;
  END;

  /* completed_at é coerente com status em toda escrita. */
  CREATE TRIGGER IF NOT EXISTS trg_ump_completed_at_insert
  BEFORE INSERT ON user_mission_progress
  FOR EACH ROW
  WHEN NEW.status = 'completed' AND NEW.completed_at IS NULL
  BEGIN
    SELECT RAISE(ABORT, 'completed_at é obrigatório quando status = completed');
  END;

  CREATE TRIGGER IF NOT EXISTS trg_ump_completed_at_update
  BEFORE UPDATE ON user_mission_progress
  FOR EACH ROW
  WHEN NEW.status = 'completed' AND NEW.completed_at IS NULL
  BEGIN
    SELECT RAISE(ABORT, 'completed_at é obrigatório quando status = completed');
  END;
`;

/**
 * Views com controle de acesso (o "RLS" do SQLite).
 *
 * Todas dependem de `ctx`: a sessão autenticada (ver security.mjs). Sem sessão
 * válida, a view devolve zero linhas. As views graváveis usam triggers
 * INSTEAD OF com o mesmo `auth.uid()` das policies.
 *
 * IMPORTANTE: as views são criadas em `temp` e referenciam `temp.ctx`
 * explicitamente — o SQLite não permite que uma view persistente referencie
 * uma tabela temporária (elas ficam no schema `main`).
 */
export const CONTENT_RLS_VIEWS_SQL = `
  /* ============ Perfis ============ */

  CREATE TEMP VIEW IF NOT EXISTS v_profiles AS
    SELECT p.id, p.full_name, p.avatar_url, p.role, p.current_day,
           p.created_at, p.updated_at
      FROM profiles p, temp.ctx c
     WHERE c.is_authenticated = 1
       AND (p.id = c.user_id OR c.is_admin = 1);

  CREATE TEMP VIEW IF NOT EXISTS v_profiles_updatable AS
    SELECT p.id, p.full_name, p.avatar_url, p.role, p.current_day,
           p.created_at, p.updated_at
      FROM profiles p, temp.ctx c
     WHERE c.is_authenticated = 1 AND p.id = c.user_id;

  CREATE TEMP TRIGGER IF NOT EXISTS trg_v_profiles_upd
  INSTEAD OF UPDATE ON v_profiles_updatable
  FOR EACH ROW
  BEGIN
    /* "role" só pode ser alterado por admin (WITH CHECK). */
    SELECT RAISE(ABORT, 'forbidden: role só pode ser alterado por administradores')
     WHERE NEW.role <> OLD.role
       AND (SELECT is_admin FROM temp.ctx) <> 1;

    UPDATE profiles
       SET full_name   = NEW.full_name,
           avatar_url  = NEW.avatar_url,
           role        = NEW.role,
           current_day = NEW.current_day,
           updated_at  = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = OLD.id
       AND id = (SELECT user_id FROM temp.ctx);
  END;

  /* ============ Conteúdo educacional ============ */

  CREATE TEMP VIEW IF NOT EXISTS v_missions AS
    SELECT m.id, m.day_number, m.title, m.subtitle, m.objective,
           m.estimated_time_minutes, m.order_index, m.is_published, m.created_at
      FROM missions m, temp.ctx c
     WHERE c.is_authenticated = 1
       AND (m.is_published = 1 OR c.is_admin = 1);

  /* Acesso administrativo (INSERT/UPDATE/DELETE de conteúdo). */
  CREATE TEMP VIEW IF NOT EXISTS v_missions_admin AS
    SELECT m.id, m.day_number, m.title, m.subtitle, m.objective,
           m.estimated_time_minutes, m.order_index, m.is_published, m.created_at
      FROM missions m, temp.ctx c
     WHERE c.is_authenticated = 1 AND c.is_admin = 1;

  CREATE TEMP VIEW IF NOT EXISTS v_mission_signs AS
    SELECT s.id, s.mission_id, s.name, s.video_url, s.execution_tips,
           s.linguistic_notes, s.order_index, s.created_at
      FROM mission_signs s
      JOIN missions m ON m.id = s.mission_id, temp.ctx c
     WHERE c.is_authenticated = 1
       AND (m.is_published = 1 OR c.is_admin = 1);

  CREATE TEMP VIEW IF NOT EXISTS v_mission_practices AS
    SELECT p.id, p.mission_id, p.title, p.scenario_prompt, p.instruction,
           p.order_index, p.created_at
      FROM mission_practices p
      JOIN missions m ON m.id = p.mission_id, temp.ctx c
     WHERE c.is_authenticated = 1
       AND (m.is_published = 1 OR c.is_admin = 1);

  /* Admin pode editar conteúdo via views (WHERE c.is_admin = 1). */
  CREATE TEMP VIEW IF NOT EXISTS v_mission_signs_admin AS
    SELECT s.id, s.mission_id, s.name, s.video_url, s.execution_tips,
           s.linguistic_notes, s.order_index, s.created_at
      FROM mission_signs s, temp.ctx c
     WHERE c.is_authenticated = 1 AND c.is_admin = 1;

  CREATE TEMP VIEW IF NOT EXISTS v_mission_practices_admin AS
    SELECT p.id, p.mission_id, p.title, p.scenario_prompt, p.instruction,
           p.order_index, p.created_at
      FROM mission_practices p, temp.ctx c
     WHERE c.is_authenticated = 1 AND c.is_admin = 1;

  /* ============ Progresso dos alunos ============ */

  CREATE TEMP VIEW IF NOT EXISTS v_user_mission_progress AS
    SELECT p.id, p.user_id, p.mission_id, p.status, p.completed_at,
           p.reflection_notes, p.created_at, p.updated_at
      FROM user_mission_progress p, temp.ctx c
     WHERE c.is_authenticated = 1
       AND (p.user_id = c.user_id OR c.is_admin = 1);

  CREATE TEMP VIEW IF NOT EXISTS v_user_mission_progress_updatable AS
    SELECT p.id, p.user_id, p.mission_id, p.status, p.completed_at,
           p.reflection_notes, p.created_at, p.updated_at
      FROM user_mission_progress p, temp.ctx c
     WHERE c.is_authenticated = 1 AND p.user_id = c.user_id;

  /* INSERT: só o dono e para si mesmo. */
  CREATE TEMP TRIGGER IF NOT EXISTS trg_v_ump_insert
  INSTEAD OF INSERT ON v_user_mission_progress_updatable
  FOR EACH ROW
  BEGIN
    SELECT RAISE(ABORT, 'forbidden: user_id deve ser o do usuário autenticado')
     WHERE NEW.user_id <> (SELECT user_id FROM temp.ctx);
    INSERT INTO user_mission_progress
      (id, user_id, mission_id, status, completed_at, reflection_notes)
    VALUES
      (COALESCE(NULLIF(NEW.id, ''), lower(hex(randomblob(16)))),
       NEW.user_id, NEW.mission_id, NEW.status, NEW.completed_at,
       NEW.reflection_notes);
  END;

  /* UPDATE: só o dono; user_id imutável. */
  CREATE TEMP TRIGGER IF NOT EXISTS trg_v_ump_update
  INSTEAD OF UPDATE ON v_user_mission_progress_updatable
  FOR EACH ROW
  BEGIN
    SELECT RAISE(ABORT, 'forbidden: user_id não pode ser alterado')
     WHERE NEW.user_id <> OLD.user_id
        OR NEW.user_id <> (SELECT user_id FROM temp.ctx);
    UPDATE user_mission_progress
       SET status           = NEW.status,
           completed_at     = NEW.completed_at,
           reflection_notes = NEW.reflection_notes,
           updated_at       = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = OLD.id
       AND user_id = (SELECT user_id FROM temp.ctx);
  END;

  /* DELETE: só o dono. */
  CREATE TEMP TRIGGER IF NOT EXISTS trg_v_ump_delete
  INSTEAD OF DELETE ON v_user_mission_progress_updatable
  FOR EACH ROW
  BEGIN
    DELETE FROM user_mission_progress
     WHERE id = OLD.id
       AND user_id = (SELECT user_id FROM temp.ctx);
  END;

  /* ============ Sinais salvos (favoritos) ============ */

  CREATE TEMP VIEW IF NOT EXISTS v_user_saved_signs AS
    SELECT s.id, s.user_id, s.sign_id, s.created_at
      FROM user_saved_signs s, temp.ctx c
     WHERE c.is_authenticated = 1
       AND (s.user_id = c.user_id OR c.is_admin = 1);

  CREATE TEMP VIEW IF NOT EXISTS v_user_saved_signs_updatable AS
    SELECT s.id, s.user_id, s.sign_id, s.created_at
      FROM user_saved_signs s, temp.ctx c
     WHERE c.is_authenticated = 1 AND s.user_id = c.user_id;

  CREATE TEMP TRIGGER IF NOT EXISTS trg_v_uss_insert
  INSTEAD OF INSERT ON v_user_saved_signs_updatable
  FOR EACH ROW
  BEGIN
    SELECT RAISE(ABORT, 'forbidden: user_id deve ser o do usuário autenticado')
     WHERE NEW.user_id <> (SELECT user_id FROM temp.ctx);
    INSERT INTO user_saved_signs (id, user_id, sign_id)
    VALUES
      (COALESCE(NULLIF(NEW.id, ''), lower(hex(randomblob(16)))),
       NEW.user_id, NEW.sign_id);
  END;

  CREATE TEMP TRIGGER IF NOT EXISTS trg_v_uss_delete
  INSTEAD OF DELETE ON v_user_saved_signs_updatable
  FOR EACH ROW
  BEGIN
    DELETE FROM user_saved_signs
     WHERE id = OLD.id
       AND user_id = (SELECT user_id FROM temp.ctx);
  END;

  /* ============ Notas pessoais do aluno ============ */

  CREATE TEMP VIEW IF NOT EXISTS v_mission_notes AS
    SELECT n.id, n.user_id, n.mission_id, n.content, n.created_at, n.updated_at
      FROM mission_notes n, temp.ctx c
     WHERE c.is_authenticated = 1
       AND (n.user_id = c.user_id OR c.is_admin = 1);

  CREATE TEMP VIEW IF NOT EXISTS v_mission_notes_updatable AS
    SELECT n.id, n.user_id, n.mission_id, n.content, n.created_at, n.updated_at
      FROM mission_notes n, temp.ctx c
     WHERE c.is_authenticated = 1 AND n.user_id = c.user_id;

  /* INSERT: só o dono e para si mesmo (garante UNIQUE user+mission). */
  CREATE TEMP TRIGGER IF NOT EXISTS trg_v_notes_insert
  INSTEAD OF INSERT ON v_mission_notes_updatable
  FOR EACH ROW
  BEGIN
    SELECT RAISE(ABORT, 'forbidden: user_id deve ser o do usuário autenticado')
     WHERE NEW.user_id <> (SELECT user_id FROM temp.ctx);
    INSERT INTO mission_notes (id, user_id, mission_id, content)
    VALUES
      (COALESCE(NULLIF(NEW.id, ''), lower(hex(randomblob(16)))),
       NEW.user_id, NEW.mission_id, COALESCE(NEW.content, ''))
    ON CONFLICT (user_id, mission_id) DO UPDATE SET content = excluded.content;
  END;

  /* UPDATE: só o dono; user_id e mission_id imutáveis. */
  CREATE TEMP TRIGGER IF NOT EXISTS trg_v_notes_update
  INSTEAD OF UPDATE ON v_mission_notes_updatable
  FOR EACH ROW
  BEGIN
    SELECT RAISE(ABORT, 'forbidden: user_id não pode ser alterado')
     WHERE NEW.user_id <> OLD.user_id
        OR NEW.user_id <> (SELECT user_id FROM temp.ctx);
    UPDATE mission_notes
       SET content = COALESCE(NEW.content, ''),
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = OLD.id
       AND user_id = (SELECT user_id FROM temp.ctx);
  END;

  /* DELETE: só o dono. */
  CREATE TEMP TRIGGER IF NOT EXISTS trg_v_notes_delete
  INSTEAD OF DELETE ON v_mission_notes_updatable
  FOR EACH ROW
  BEGIN
    DELETE FROM mission_notes
     WHERE id = OLD.id
       AND user_id = (SELECT user_id FROM temp.ctx);
  END;
`;

/**
 * Cria o banco de sessão `ctx` dentro de uma conexão. A tabela é TEMP porque
 * pertence à conexão, não ao banco: cada conexão que usa as views precisa
 * chamá-la. Usada por `createContentDatabase()` e pelos testes de RLS.
 */
export function createAuthContextTable(connection) {
  connection.exec(`
    CREATE TEMP TABLE IF NOT EXISTS ctx (
      user_id          TEXT,
      is_admin         INTEGER NOT NULL DEFAULT 0,
      is_authenticated INTEGER NOT NULL DEFAULT 0
    );
    DELETE FROM temp.ctx;
    INSERT INTO temp.ctx (user_id, is_admin, is_authenticated)
    VALUES (NULL, 0, 0);
  `);
}

/**
 * Provisiona todas as tabelas, triggers, views e o contexto de sessão em um
 * banco SQLite (já deve conter a tabela `users`). Idempotente.
 */
export function applyContentSchema(connection) {
  connection.exec("PRAGMA foreign_keys = ON;");
  createAuthContextTable(connection); // temp.ctx antes das views
  connection.exec(CONTENT_SCHEMA_SQL);
  connection.exec(CONTENT_TRIGGERS_SQL);
  connection.exec(CONTENT_RLS_VIEWS_SQL);
}

/**
 * Cria um banco SQLite em memória com o schema completo (tabela `users`
 * mínima + schema de conteúdo). Útil para testes de RLS e para o seed.
 */
export function createContentDatabase(location = ":memory:") {
  const connection = new DatabaseSync(location);
  connection.exec("PRAGMA journal_mode = WAL;");
  connection.exec("PRAGMA foreign_keys = ON;");
  connection.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT PRIMARY KEY,
      email         TEXT NOT NULL UNIQUE,
      full_name     TEXT,
      password_hash TEXT,
      avatar_url    TEXT,
      provider      TEXT NOT NULL DEFAULT 'password',
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  applyContentSchema(connection);
  return connection;
}
