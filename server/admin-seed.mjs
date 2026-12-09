/**
 * Seed de demonstração da Área Administrativa.
 *
 * Popula o SQLite com dados REALISTAS o bastante para o painel admin ter
 * métricas, funil, logs de IA e chamados — sem tocar no conteúdo das missões
 * e sem sobrescrever contas reais (usa ids determinísticos com prefixo
 * "demo-" e só insere o que ainda não existe).
 *
 * Uso:
 *   node server/admin-seed.mjs            (grava no banco de dev)
 *   ADMIN_SEED=force node server/admin-seed.mjs  (reinsere os registros demo)
 *
 * Acesso de teste: admin@librasemtravar.example / admin123
 */
import { createHash } from "node:crypto";
import { db } from "./db.mjs";
import { hashPassword } from "./auth-utils.mjs";

const DEMO_PREFIX = "demo-";
const DAY_MS = 24 * 60 * 60 * 1000;

function iso(daysAgo, hour = 10, minute = 0) {
  const date = new Date(Date.now() - daysAgo * DAY_MS);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function demoId(key) {
  return `${DEMO_PREFIX}${createHash("sha1").update(`admin-seed:${key}`).digest("hex").slice(0, 12)}`;
}

const STUDENTS = [
  { key: "admin", name: "Cláudia Especialista", email: "admin@librasemtravar.example", role: "admin", plan: "pro", day: 8, daysAgo: 40 },
  { key: "ana", name: "Ana Beatriz Lima", email: "ana.lima@exemplo.com", plan: "pro", day: 8, daysAgo: 32 },
  { key: "bruno", name: "Bruno Carvalho", email: "bruno.carvalho@exemplo.com", plan: "paid", day: 6, daysAgo: 27 },
  { key: "carla", name: "Carla Mendonça", email: "carla.m@exemplo.com", plan: "paid", day: 4, daysAgo: 19 },
  { key: "diego", name: "Diego Rocha", email: "diego.rocha@exemplo.com", plan: "free", day: 3, daysAgo: 12 },
  { key: "elisa", name: "Elisa Fontes", email: "elisa.fontes@exemplo.com", plan: "pro", day: 5, daysAgo: 9 },
  { key: "felipe", name: "Felipe Nunes", email: "felipe.nunes@exemplo.com", plan: "free", day: 2, daysAgo: 6 },
  { key: "gabi", name: "Gabriela Santos", email: "gabi.santos@exemplo.com", plan: "free", day: 1, daysAgo: 4 },
  { key: "heitor", name: "Heitor Albuquerque", email: "heitor.a@exemplo.com", plan: "paid", day: 7, daysAgo: 3 },
  { key: "isabel", name: "Isabel Duarte", email: "isabel.duarte@exemplo.com", plan: "free", day: 1, daysAgo: 2, inactive: true },
  { key: "joao", name: "João Pedro Alves", email: "joao.pedro@exemplo.com", plan: "free", day: 1, daysAgo: 1 },
];

const AI_SAMPLES = [
  {
    question: "Como faço o sinal de 'bom dia' corretamente?",
    answer:
      "O sinal de 'bom dia' é composto: primeiro faça 'bom' (mão em garra saindo da boca) e depois 'manhã' (mão fechada tocando a testa e subindo). Mantenha a expressão facial amigável.",
    feedback: "up",
    tokens: 168,
    latency: 820,
  },
  {
    question: "Qual a diferença entre 'tarde' e 'noite'?",
    answer:
      "Em 'tarde', o antebraço se inclina como se o sol estivesse caindo; em 'noite', a mão desce sobre a palma da outra mão indicando o fim do dia. Contexto e expressão ajudam a distinguir.",
    feedback: "up",
    tokens: 201,
    latency: 935,
  },
  {
    question: "Meu vídeo da missão 4 não carrega no celular.",
    answer:
      "Tente recarregar a página e verificar sua conexão. Se persistir, avise nossa equipe pela Central de Suporte para que o especialista revise o vídeo da Missão 04.",
    feedback: "down",
    tokens: 132,
    latency: 1180,
  },
  {
    question: "Posso usar LIBRAS em atendimentos por vídeo?",
    answer:
      "Sim! Em atendimentos remotos, garanta enquadramento do tronco e das mãos, boa iluminação e olhe para a câmera para manter contato visual com a pessoa surda.",
    feedback: null,
    tokens: 174,
    latency: 760,
  },
  {
    question: "Qual a variação regional do sinal de 'ônibus'?",
    answer:
      "O sinal de 'ônibus' varia bastante entre estados. Registre a variação que o aluno usa e apresente a forma de referência da sua região como ponto de partida.",
    feedback: "up",
    tokens: 189,
    latency: 890,
  },
  {
    question: "O tutor pode traduzir frases longas?",
    answer: "",
    status: "error",
    feedback: null,
    tokens: 0,
    latency: 2400,
  },
  {
    question: "Como lembrar dos sinais da família?",
    answer:
      "Use a Revisão Rápida: os sinais das missões concluídas ficam disponíveis lá. Revise 5 sinais por dia e pratique com expressão facial marcada.",
    feedback: "up",
    tokens: 156,
    latency: 700,
  },
];

const TICKETS = [
  {
    key: "t1",
    student: "carla",
    category: "duvida_libras",
    message: "O sinal de 'tudo bem' tem variação regional? Vi duas formas diferentes no vídeo do Dia 01.",
    status: "aberto",
    missionDay: 1,
    daysAgo: 0,
  },
  {
    key: "t2",
    student: "diego",
    category: "problema_video",
    message: "O vídeo da Missão 04 não carrega no meu celular Android. Já tentei no 4G e no Wi-Fi.",
    status: "aberto",
    missionDay: 4,
    daysAgo: 0,
  },
  {
    key: "t3",
    student: "felipe",
    category: "sugestao",
    message: "Seria ótimo poder salvar os sinais da missão para revisar depois com áudio reduzido.",
    status: "em_analise",
    missionDay: 2,
    daysAgo: 1,
    notes: "Boa sugestão — avaliando com o time de produto a inclusão do botão de favoritar.",
  },
  {
    key: "t4",
    student: "elisa",
    category: "duvida_libras",
    message: "Qual a melhor configuração de mão para o sinal de 'obrigado'?",
    status: "resolvido",
    missionDay: 3,
    daysAgo: 3,
    notes: "Respondido: mão aberta tocando a boca e movendo para frente, com expressão de agradecimento.",
  },
  {
    key: "t5",
    student: "gabi",
    category: "outro",
    message: "Gostaria de receber certificado ao final dos 7 dias.",
    status: "em_analise",
    missionDay: 1,
    daysAgo: 2,
  },
];

function uid() {
  return createHash("sha1").update(`${Date.now()}-${Math.random()}`).digest("hex");
}

export function seedAdminDemo(connection = db, { force = false } = {}) {
  const summary = { students: 0, lessons: 0, aiMessages: 0, tickets: 0, activity: 0 };

  // Missões publicadas (para vincular progresso e IA).
  const missions = connection
    .prepare("SELECT id, day_number FROM missions WHERE is_published = 1 ORDER BY day_number")
    .all();

  if (missions.length === 0) {
    return { ...summary, skipped: "sem missões publicadas" };
  }

  const insertUser = connection.prepare(
    `INSERT OR IGNORE INTO users (id, email, full_name, password_hash, provider, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'password', ?, ?)`,
  );
  const insertProfile = connection.prepare(
    `INSERT INTO profiles (id, full_name, role, current_day, plan, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       role = excluded.role,
       current_day = excluded.current_day,
       plan = excluded.plan,
       is_active = excluded.is_active`,
  );
  const insertProgress = connection.prepare(
    `INSERT OR IGNORE INTO user_mission_progress
       (id, user_id, mission_id, status, completed_at, created_at, updated_at)
     VALUES (?, ?, ?, 'completed', ?, ?, ?)`,
  );
  const countExisting = (id) =>
    connection.prepare("SELECT COUNT(*) AS total FROM users WHERE id = ?").get(id).total;

  const idsByKey = new Map();

  for (const student of STUDENTS) {
    const id = demoId(student.key);
    idsByKey.set(student.key, id);

    if (countExisting(id) === 0) {
      const createdAt = iso(student.daysAgo, 9, 12);
      insertUser.run(
        id,
        student.email,
        student.name,
        hashPassword(student.key === "admin" ? "admin123" : "demo1234"),
        createdAt,
        createdAt,
      );
      summary.students += 1;
    }

    const createdAt = iso(student.daysAgo, 9, 12);
    insertProfile.run(
      id,
      student.name,
      student.role ?? "user",
      Math.max(0, student.day - 1),
      student.plan,
      student.inactive ? 0 : 1,
      createdAt,
      createdAt,
    );

    // Progresso: concluiu todos os dias anteriores ao dia atual.
    const completedDays = Math.max(0, student.day - 1);
    for (const mission of missions) {
      if (Number(mission.day_number) > completedDays) break;
      if (Number(mission.day_number) > 8) continue;
      const completedAt = iso(Math.max(0, student.daysAgo - Number(mission.day_number)));
      const result = insertProgress.run(
        demoId(`${student.key}-m${mission.day_number}`),
        id,
        mission.id,
        completedAt,
        completedAt,
        completedAt,
      );
      if (result.changes > 0) summary.lessons += 1;
    }
  }

  // Sessões (último acesso) — alimenta "Último Acesso" na tabela.
  const insertSession = connection.prepare(
    `INSERT OR IGNORE INTO sessions (id, user_id, user_agent, created_at, expires_at)
     VALUES (?, ?, 'Demo Seed', ?, ?)`,
  );
  for (const student of STUDENTS) {
    const id = idsByKey.get(student.key);
    insertSession.run(
      demoId(`${student.key}-session`),
      id,
      iso(Math.min(student.daysAgo, 2), 18, 30),
      iso(-30),
    );
  }

  // Conversas + mensagens do Tutor IA.
  if (force || connection.prepare("SELECT COUNT(*) AS total FROM ai_messages WHERE user_id LIKE 'demo-%'").get().total === 0) {
    const insertConv = connection.prepare(
      `INSERT OR IGNORE INTO ai_conversations (id, user_id, mission_id, title, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    const insertMsg = connection.prepare(
      `INSERT OR IGNORE INTO ai_messages
         (id, conversation_id, user_id, mission_id, question, answer, tokens_used,
          latency_ms, status, feedback, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    const aiStudents = ["ana", "bruno", "carla", "diego", "elisa", "felipe", "gabi", "joao"];

    AI_SAMPLES.forEach((sample, index) => {
      const studentKey = aiStudents[index % aiStudents.length];
      const studentId = idsByKey.get(studentKey);
      if (!studentId) return;
      const mission = missions[index % missions.length];
      const convId = demoId(`conv-${index}`);
      const createdAt = iso(index === 5 ? 0 : index % 5, 20 - index, 15);
      insertConv.run(convId, studentId, mission.id, "Dúvidas do desafio", createdAt, createdAt);
      const result = insertMsg.run(
        demoId(`msg-${index}`),
        convId,
        studentId,
        mission.id,
        sample.question,
        sample.answer,
        sample.tokens,
        sample.latency,
        sample.status ?? "ok",
        sample.feedback ?? null,
        createdAt,
      );
      if (result.changes > 0) summary.aiMessages += 1;
    });
  }

  // Chamados de suporte.
  if (force || connection.prepare("SELECT COUNT(*) AS total FROM feedback_tickets WHERE user_id LIKE 'demo-%'").get().total === 0) {
    const insertTicket = connection.prepare(
      `INSERT OR IGNORE INTO feedback_tickets
         (id, user_id, category, message, status, admin_notes, mission_day, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const ticket of TICKETS) {
      const studentId = idsByKey.get(ticket.student);
      if (!studentId) continue;
      const createdAt = iso(ticket.daysAgo, 15, 40);
      const result = insertTicket.run(
        demoId(ticket.key),
        studentId,
        ticket.category,
        ticket.message,
        ticket.status,
        ticket.notes ?? null,
        ticket.missionDay,
        createdAt,
        createdAt,
      );
      if (result.changes > 0) summary.tickets += 1;
    }
  }

  // Feed de atividades administrativas.
  if (force || connection.prepare("SELECT COUNT(*) AS total FROM admin_activity_log WHERE id LIKE 'demo-%'").get().total === 0) {
    const adminId = idsByKey.get("admin");
    const insertLog = connection.prepare(
      `INSERT OR IGNORE INTO admin_activity_log (id, actor_id, kind, message, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    );
    const logs = [
      ["log-1", "plan_changed", "Ana Beatriz Lima fez upgrade para o Plano Pro", 0, 19],
      ["log-2", "content_review", "Especialista revisou os sinais do Dia 03", 1, 14],
      ["log-3", "user_blocked", "Conta de Isabel Duarte bloqueada por solicitação", 3, 11],
      ["log-4", "content_review", "Novo sinal 'saudade' publicado no Dia 05", 4, 16],
    ];
    for (const [key, kind, message, daysAgo, hour] of logs) {
      const result = insertLog.run(demoId(key), adminId, kind, message, iso(daysAgo, hour, 5));
      if (result.changes > 0) summary.activity += 1;
    }
  }

  void uid;
  return summary;
}

/** Permite executar direto: `node server/admin-seed.mjs`. */
const isMain = process.argv[1]?.replace(/\\/g, "/").endsWith("server/admin-seed.mjs");
if (isMain) {
  const summary = seedAdminDemo(db, { force: process.env.ADMIN_SEED === "force" });
  console.info(
    `[admin-seed] alunos: ${summary.students} | aulas concluídas: ${summary.lessons} | ` +
      `mensagens IA: ${summary.aiMessages} | chamados: ${summary.tickets} | logs: ${summary.activity}`,
  );
  console.info("[admin-seed] login admin: admin@librasemtravar.example / admin123");
}
