/**
 * Seed de contas de teste para DEMONSTRAÇÃO / PRODUÇÃO.
 *
 * Cria exatamente:
 *   • 1 administrador  (painel /admin)
 *   • 10 usuários comuns (alunos) com listas de progresso diferentes
 *
 * Todas as contas são reais (login por e-mail + senha funciona) e usam ids
 * determinísticos com prefixo "demo-" — rodar o script novamente NÃO duplica
 * nada: atualiza perfil, plano, dia atual e progresso.
 *
 * Uso:
 *   node server/demo-seed.mjs
 *   DEMO_RESEED=force node server/demo-seed.mjs        (recria sessões e
 *                                                      mensagens de IA)
 *   node server/demo-seed.mjs --json                    (saída em JSON)
 *
 * Variáveis opcionais:
 *   DEMO_PASSWORD        senha dos 10 alunos (padrão: aluno1234)
 *   DEMO_ADMIN_PASSWORD  senha do admin     (padrão: admin123)
 *   DEMO_EMAIL_DOMAIN    domínio dos e-mails (padrão: demo.librasemtravar.app)
 *   DEMO_RESEED=force    recria sessões e mensagens de IA já existentes
 *
 * No boot do servidor, `DEMO_SEED=1` aplica este seed automaticamente
 * (veja db.mjs); `DEMO_SEED=skip` desliga tudo.
 *
 * O banco é o mesmo usado pela API (data/libras-sem-travar.db) — defina
 * DB_PATH se o seu deploy guarda o SQLite em outro lugar.
 */
import { createHash } from "node:crypto";
import { db } from "./db.mjs";
import { hashPassword } from "./auth-utils.mjs";

const DEMO_PREFIX = "demo-";
const DAY_MS = 24 * 60 * 60 * 1000;

const PASSWORD = process.env.DEMO_PASSWORD || "aluno1234";
const ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD || "admin123";
const DOMAIN = (process.env.DEMO_EMAIL_DOMAIN || "demo.librasemtravar.app").trim().toLowerCase();

/** Timestamp no mesmo formato gravado pelo SQLite: `YYYY-MM-DD HH:MM:SS`. */
function iso(daysAgo, hour = 10, minute = 0) {
  const date = new Date(Date.now() - daysAgo * DAY_MS);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString().replace("T", " ").slice(0, 19);
}

function demoId(key) {
  return `${DEMO_PREFIX}${createHash("sha1").update(`demo-seed:v2:${key}`).digest("hex").slice(0, 12)}`;
}

/** 1 admin + 10 alunos. `day` = dia atual (1..8); `done` = dias já concluídos. */
const ACCOUNTS = [
  // ── Administração ──────────────────────────────────────────────────────────
  {
    key: "admin",
    role: "admin",
    name: "Cláudia Especialista",
    email: `admin@${DOMAIN}`,
    password: ADMIN_PASSWORD,
    plan: "pro",
    day: 8,
    done: 7,
    daysAgo: 45,
  },

  // ── Alunos (10) ────────────────────────────────────────────────────────────
  { key: "u01", name: "Ana Beatriz Lima", email: `ana@${DOMAIN}`, plan: "pro", day: 8, done: 7, daysAgo: 30 },
  { key: "u02", name: "Bruno Carvalho", email: `bruno@${DOMAIN}`, plan: "paid", day: 7, done: 6, daysAgo: 26 },
  { key: "u03", name: "Carla Mendonça", email: `carla@${DOMAIN}`, plan: "paid", day: 6, done: 5, daysAgo: 20 },
  { key: "u04", name: "Diego Rocha", email: `diego@${DOMAIN}`, plan: "free", day: 5, done: 3, daysAgo: 15 },
  { key: "u05", name: "Elisa Fontes", email: `elisa@${DOMAIN}`, plan: "pro", day: 8, done: 7, daysAgo: 12 },
  { key: "u06", name: "Felipe Nunes", email: `felipe@${DOMAIN}`, plan: "free", day: 3, done: 2, daysAgo: 9 },
  { key: "u07", name: "Gabriela Santos", email: `gabi@${DOMAIN}`, plan: "free", day: 2, done: 1, daysAgo: 6 },
  { key: "u08", name: "Heitor Albuquerque", email: `heitor@${DOMAIN}`, plan: "paid", day: 7, done: 6, daysAgo: 4 },
  { key: "u09", name: "Isabel Duarte", email: `isabel@${DOMAIN}`, plan: "free", day: 1, done: 0, daysAgo: 2 },
  { key: "u10", name: "João Pedro Alves", email: `joao@${DOMAIN}`, plan: "free", day: 1, done: 0, daysAgo: 1 },
];

const NOTES = {
  u01: ["Consegui soletrar meu nome sem esquecer letras!", "Expressão facial ainda tensa, preciso relaxar."],
  u02: ["Melhorei a clareza do sinal de 'tudo bem'.", "Dificuldade em lembrar a ordem 'bom' + 'dia'."],
  u03: ["Primeira aula completa, animada!", "Sinal de 'mãe' x 'pai' já está claro."],
  u05: ["Revisei os sinais do dia anterior antes de começar.", "Soletração mais rápida hoje."],
  u08: ["Preciso praticar o alfabeto manual todos os dias."],
};

const AI_SAMPLES = [
  { question: "Como faço o sinal de 'bom dia' corretamente?", answer: "Combine 'bom' (mão em garra saindo da boca) com 'manhã' (mão fechada tocando a testa e subindo)." },
  { question: "Qual a diferença entre 'tarde' e 'noite'?", answer: "Em 'tarde', o antebraço inclina como o sol caindo; em 'noite', a mão desce sobre a palma, indicando o fim do dia." },
  { question: "Posso soletrar o sobrenome em vez de usar sinal?", answer: "Sim — a soletração manual é usada para nomes próprios e termos sem sinal. A direção do olhar precisa acompanhar as mãos." },
  { question: "Como treinar a expressão facial?", answer: "Grave-se executando perguntas: sobrancelhas franzidas para 'qual?', sobrancelhas levantadas para 'tudo bem?'." },
];

/**
 * Popula contas de teste. Idempotente.
 * @returns {{admin: string, students: number, created: number, lessons: number, notes: number, ai: number}}
 */
export function seedDemoAccounts(connection = db, { force = false } = {}) {
  const summary = { admin: "", students: 0, created: 0, lessons: 0, notes: 0, ai: 0 };

  const missions = connection
    .prepare("SELECT id, day_number FROM missions WHERE is_published = 1 ORDER BY day_number")
    .all();
  if (missions.length === 0) return { ...summary, skipped: "sem missões publicadas" };

  const insertUser = connection.prepare(
    `INSERT INTO users (id, email, full_name, password_hash, provider, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'password', ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       email = excluded.email,
       full_name = excluded.full_name,
       password_hash = excluded.password_hash,
       updated_at = excluded.updated_at`,
  );
  const insertProfile = connection.prepare(
    `INSERT INTO profiles (id, full_name, role, current_day, plan, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       full_name = excluded.full_name,
       role = excluded.role,
       current_day = excluded.current_day,
       plan = excluded.plan,
       is_active = 1,
       updated_at = excluded.updated_at`,
  );
  const insertProgress = connection.prepare(
    `INSERT INTO user_mission_progress
       (id, user_id, mission_id, status, completed_at, created_at, updated_at)
     VALUES (?, ?, ?, 'completed', ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       status = 'completed',
       completed_at = excluded.completed_at,
       updated_at = excluded.updated_at`,
  );
  const insertSession = connection.prepare(
    `INSERT OR IGNORE INTO sessions (id, user_id, user_agent, created_at, expires_at)
     VALUES (?, ?, 'Demo Seed', ?, ?)`,
  );
  const insertNote = connection.prepare(
    `INSERT INTO mission_notes (id, user_id, mission_id, content, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET content = excluded.content`,
  );
  const insertConv = connection.prepare(
    `INSERT OR IGNORE INTO ai_conversations (id, user_id, mission_id, title, created_at, updated_at)
     VALUES (?, ?, ?, 'Tutor IA', ?, ?)`,
  );
  const insertMsg = connection.prepare(
    `INSERT OR IGNORE INTO ai_messages
       (id, conversation_id, user_id, mission_id, question, answer, tokens_used,
        latency_ms, status, feedback, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ok', NULL, ?)`,
  );
  const userExists = connection.prepare("SELECT 1 AS ok FROM users WHERE id = ?");

  connection.exec("BEGIN IMMEDIATE;");
  try {
    for (const account of ACCOUNTS) {
      const id = demoId(account.key);
      const createdAt = iso(account.daysAgo, 9, 12);
      const isAdmin = account.role === "admin";
      const password = account.password ?? PASSWORD;
      const email = account.email.trim().toLowerCase();

      if (!userExists.get(id)) summary.created += 1;

      insertUser.run(id, email, account.name, hashPassword(password), createdAt, createdAt);
      insertProfile.run(
        id,
        account.name,
        isAdmin ? "admin" : "user",
        Math.min(Math.max(account.day - 1, 0), 7),
        account.plan,
        createdAt,
        createdAt,
      );

      // Progresso: dias 1..done concluídos (datas coerentes com a criação).
      const completedDays = Math.min(account.done, missions.length);
      missions.forEach((mission, index) => {
        if (index >= completedDays) return;
        const completedAt = iso(Math.max(0, account.daysAgo - (index + 1)), 19, 30);
        const result = insertProgress.run(
          demoId(`${account.key}-m${mission.day_number}`),
          id,
          mission.id,
          completedAt,
          completedAt,
          completedAt,
        );
        if (result.changes > 0) summary.lessons += 1;
      });

      // Anotações de prática (aparecem no detalhe do aluno no admin).
      const notes = NOTES[account.key] ?? [];
      notes.forEach((content, index) => {
        const mission = missions[Math.min(index, completedDays - 1)];
        if (!mission) return;
        const at = iso(Math.max(0, account.daysAgo - (index + 2)), 21, 5);
        insertNote.run(demoId(`${account.key}-note-${index}`), id, mission.id, content, at);
        summary.notes += 1;
      });

      // Sessão (alimenta "último acesso" no painel).
      insertSession.run(
        demoId(`${account.key}-session`),
        id,
        iso(Math.min(account.daysAgo, 2), 18, 30),
        iso(-30, 18, 30),
      );

      if (isAdmin) summary.admin = email;
      else summary.students += 1;
    }

    // Conversas do Tutor IA para os alunos que já começaram.
    if (force || connection.prepare("SELECT COUNT(*) AS total FROM ai_messages WHERE user_id LIKE 'demo-%'").get().total === 0) {
      const students = ACCOUNTS.filter((a) => a.role !== "admin" && a.done > 0);
      AI_SAMPLES.forEach((sample, index) => {
        const student = students[index % students.length];
        if (!student) return;
        const studentId = demoId(student.key);
        const missionIndex = Math.min(Math.max(student.done - 1, 0), missions.length - 1);
        const mission = missions[missionIndex];
        const convId = demoId(`${student.key}-conv-${index}`);
        const at = iso(index + 1, 20 - index, 15);
        insertConv.run(convId, studentId, mission.id, at, at);
        const result = insertMsg.run(
          demoId(`${student.key}-msg-${index}`),
          convId,
          studentId,
          mission.id,
          sample.question,
          sample.answer,
          120 + index * 27,
          700 + index * 110,
          at,
        );
        if (result.changes > 0) summary.ai += 1;
      });
    }

    connection.exec("COMMIT;");
  } catch (error) {
    try {
      connection.exec("ROLLBACK;");
    } catch {
      /* noop */
    }
    throw error;
  }

  return summary;
}

/** Lista as credenciais reais criadas (para log/JSON). */
export function listDemoCredentials() {
  return {
    admin: { email: `admin@${DOMAIN}`, password: ADMIN_PASSWORD },
    students: ACCOUNTS.filter((a) => a.role !== "admin").map((a) => ({
      email: a.email.toLowerCase(),
      password: PASSWORD,
      name: a.name,
      plan: a.plan,
    })),
  };
}

const isMain = process.argv[1]?.replace(/\\/g, "/").endsWith("server/demo-seed.mjs");
if (isMain) {
  const asJson = process.argv.includes("--json");
  const summary = seedDemoAccounts(db, { force: process.env.DEMO_RESEED === "force" });
  const credentials = listDemoCredentials();

  if (asJson) {
    console.log(JSON.stringify({ summary, credentials }, null, 2));
  } else {
    console.info(
      `[demo-seed] admin: ${summary.admin} | alunos: ${summary.students} | ` +
        `novos usuários: ${summary.created} | aulas concluídas: ${summary.lessons} | ` +
        `anotações: ${summary.notes} | mensagens IA: ${summary.ai}`,
    );
    console.info(`[demo-seed] admin  → ${credentials.admin.email} / ${credentials.admin.password}`);
    console.info(`[demo-seed] alunos → senha "${PASSWORD}" para:`);
    for (const student of credentials.students) {
      console.info(`  • ${student.email}  (${student.name}, ${student.plan})`);
    }
  }
}
