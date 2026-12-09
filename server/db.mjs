/**
 * Camada de persistência — SQLite (node:sqlite, embutido no Node 22.5+).
 *
 * Guarda identidade (usuários, sessões, tokens de recuperação) e o domínio
 * pedagógico do desafio (schema.mjs: profiles, missions, mission_signs,
 * mission_practices, user_mission_progress, user_saved_signs).
 *
 * Regras de missões/vídeos/pagamento ficam em `content-service.mjs`; aqui só
 * há persistência e as regras de acesso (security.mjs).
 */
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyContentSchema } from "./schema.mjs";
import { applyAdminSchema, ADMIN_VIEWS_SQL } from "./admin-schema.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, "..", "data");
mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(path.join(dataDir, "libras-sem-travar.db"));

db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id              TEXT PRIMARY KEY,
    email           TEXT NOT NULL UNIQUE,
    full_name       TEXT,
    password_hash   TEXT,
    avatar_url      TEXT,
    provider        TEXT NOT NULL DEFAULT 'password',
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id          TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL,
    user_agent  TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    expires_at  TEXT NOT NULL,
    revoked_at  TEXT,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

  CREATE TABLE IF NOT EXISTS password_resets (
    id          TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL,
    token_hash  TEXT NOT NULL UNIQUE,
    expires_at  TEXT NOT NULL,
    used_at     TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets (user_id);
`);

/* Domínio pedagógico + "RLS" em views/triggers (schema.mjs). */
applyContentSchema(db);

/* Área administrativa: colunas extras, tickets, logs de IA e views admin. */
applyAdminSchema(db);
db.exec(ADMIN_VIEWS_SQL);

/*
 * Perfil é criado no mesmo momento do cadastro (INSERT em users), como um
 * trigger do banco — equivalente à policy "INSERT: criação automática via
 * trigger no momento do cadastro do usuário".
 */
db.exec(`
  CREATE TRIGGER IF NOT EXISTS trg_users_create_profile
  AFTER INSERT ON users
  FOR EACH ROW
  BEGIN
    INSERT INTO profiles (id, full_name, avatar_url)
    VALUES (NEW.id, COALESCE(NEW.full_name, ''), NEW.avatar_url)
    ON CONFLICT (id) DO NOTHING;
  END;
`);

/* Contas legadas (criadas antes do schema de conteúdo) ganham perfil agora. */
db.exec(`
  INSERT INTO profiles (id, full_name, avatar_url)
  SELECT u.id, COALESCE(u.full_name, ''), u.avatar_url
    FROM users u
   WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id = u.id);
`);

/*
 * Carrega os 7 dias na primeira inicialização. Depois disso o conteúdo pode ser
 * editado por administradores sem ser sobrescrito a cada boot.
 * Forçar a ressincronização: SEED_CONTENT=force npm run dev
 */
const missionCount = db.prepare("SELECT COUNT(*) AS total FROM missions").get();
if (missionCount.total === 0 || process.env.SEED_CONTENT === "force") {
  // Import dinâmico: o seed importa este módulo, então a carga só acontece
  // depois que `db` e `storage` já estão totalmente inicializados.
  const { seedContent } = await import("./seed.mjs");
  const summary = seedContent(db);
  console.info(
    `[db] seed aplicado: ${summary.missions} missões, ${summary.signs} sinais, ` +
      `${summary.practices} práticas.`,
  );
}

/*
 * Contas de demonstração para testar em produção (admin + 10 alunos).
 * Opt-in explícito: DEMO_SEED=1 node server/standalone.mjs
 * Desligar: DEMO_SEED=skip (vence qualquer outro valor).
 */
if (process.env.DEMO_SEED && process.env.DEMO_SEED !== "skip") {
  const { seedDemoAccounts, listDemoCredentials } = await import("./demo-seed.mjs");
  const demo = seedDemoAccounts(db, { force: process.env.DEMO_SEED === "force" });
  const credentials = listDemoCredentials();
  console.info(
    `[db] demo: ${demo.students} alunos + admin (${demo.created} novos). ` +
      `Login admin: ${credentials.admin.email} / ${credentials.admin.password}`,
  );
}

export const storage = {
  findUserByEmail(email) {
    return db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(email.trim().toLowerCase());
  },

  findUserById(id) {
    return db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  },

  createUser({ id, email, fullName, passwordHash, avatarUrl, provider }) {
    db.prepare(
      `INSERT INTO users (id, email, full_name, password_hash, avatar_url, provider)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      email.trim().toLowerCase(),
      fullName ?? null,
      passwordHash ?? null,
      avatarUrl ?? null,
      provider ?? "password",
    );
    // Garante o perfil mesmo se o trigger estiver desabilitado.
    db.prepare(
      `INSERT INTO profiles (id, full_name, avatar_url)
       VALUES (?, ?, ?)
       ON CONFLICT (id) DO NOTHING`,
    ).run(id, fullName ?? "", avatarUrl ?? null);
    return storage.findUserById(id);
  },

  updateUser(id, fields) {
    const allowed = ["full_name", "password_hash", "avatar_url", "provider", "updated_at"];
    const keys = Object.keys(fields).filter((key) => allowed.includes(key));
    if (keys.length === 0) return storage.findUserById(id);
    const assignments = keys.map((key) => `${key} = ?`).join(", ");
    const values = keys.map((key) => fields[key]);
    db.prepare(`UPDATE users SET ${assignments} WHERE id = ?`).run(...values, id);
    return storage.findUserById(id);
  },

  createSession({ id, userId, userAgent, expiresAt }) {
    db.prepare(
      `INSERT INTO sessions (id, user_id, user_agent, expires_at)
       VALUES (?, ?, ?, ?)`,
    ).run(id, userId, userAgent ?? null, expiresAt);
  },

  findSessionWithUser(sessionId) {
    return db
      .prepare(
        `SELECT s.*, u.email, u.full_name, u.avatar_url, u.provider
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.id = ?`,
      )
      .get(sessionId);
  },

  revokeSession(sessionId) {
    db.prepare(
      `UPDATE sessions SET revoked_at = datetime('now') WHERE id = ? AND revoked_at IS NULL`,
    ).run(sessionId);
  },

  revokeAllSessions(userId) {
    db.prepare(
      `UPDATE sessions SET revoked_at = datetime('now')
       WHERE user_id = ? AND revoked_at IS NULL`,
    ).run(userId);
  },

  createPasswordReset({ id, userId, tokenHash, expiresAt }) {
    db.prepare(
      `INSERT INTO password_resets (id, user_id, token_hash, expires_at)
       VALUES (?, ?, ?, ?)`,
    ).run(id, userId, tokenHash, expiresAt);
  },

  findPasswordResetByHash(tokenHash) {
    return db
      .prepare("SELECT * FROM password_resets WHERE token_hash = ?")
      .get(tokenHash);
  },

  markPasswordResetUsed(id) {
    db.prepare(
      `UPDATE password_resets SET used_at = datetime('now') WHERE id = ?`,
    ).run(id);
  },

  /* ---------------- Perfis (leitura interna, sem RLS) ---------------- */

  findProfileById(id) {
    return db.prepare("SELECT * FROM profiles WHERE id = ?").get(id);
  },

  findProfileWithEmail(id) {
    return db
      .prepare(
        `SELECT p.*, u.email, u.provider
           FROM profiles p
           JOIN users u ON u.id = p.id
          WHERE p.id = ?`,
      )
      .get(id);
  },
};

