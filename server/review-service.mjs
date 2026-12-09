/**
 * Revisão rápida de sinais — consultas sobre o vocabulário já desbloqueado.
 *
 * O catálogo de revisão (`/revisao`) lista exclusivamente os sinais das
 * missões que o aluno já concluiu. A consulta roda no SQLite e já devolve,
 * junto de cada sinal, o dia/missão de origem, a categoria inferida e a nota
 * pessoal que o aluno escreveu naquele dia — tudo no servidor, para o cliente
 * não precisar recombinar dados de endpoints diferentes.
 *
 * A "categoria" não é uma coluna do schema: é derivada do número do dia,
 * usando os mesmos temas das missões do seed. Fica aqui para manter o
 * contrato estável caso uma coluna real venha a existir depois.
 */
import { db } from "./db.mjs";
import { withAuthContext } from "./security.mjs";

/** Tema pedagógico de cada dia do desafio. */
const CATEGORY_BY_DAY = {
  1: "Apresentação",
  2: "Cumprimentos",
  3: "Perguntas",
  4: "Família",
  5: "Emoções",
  6: "Cotidiano",
  7: "Diálogo",
};

/** Palavras-chave extras por dia (ajudam a busca textual). */
const KEYWORDS_BY_DAY = {
  1: "oi olá saudação apresentação nome prazer",
  2: "bom dia boa tarde boa noite cumprimento",
  3: "pergunta onde como quando qual",
  4: "família pai mãe filho filha amigo",
  5: "emoção sentimento feliz triste calmo cansado",
  6: "ajuda favor repetir devagar cotidiano",
  7: "diálogo conversa revisão interação",
};

/** Devolve o vocabulário desbloqueado (missões concluídas). */
export function getReviewCatalog(auth) {
  return withAuthContext(db, auth, (conn) => {
    const completed = conn
      .prepare(
        `SELECT m.day_number, m.id AS mission_id, m.title, p.completed_at
           FROM v_user_mission_progress p
           JOIN v_missions m ON m.id = p.mission_id
          WHERE p.user_id = ? AND p.status = 'completed'`,
      )
      .all(auth.user.id);

    const dayNumbers = completed
      .map((row) => Number(row.day_number))
      .filter((day) => Number.isFinite(day))
      .sort((a, b) => a - b);

    const missionInfo = new Map(
      completed.map((row) => [row.mission_id, { dayNumber: Number(row.day_number), title: row.title }]),
    );

    const notes = conn
      .prepare("SELECT mission_id, content FROM v_mission_notes WHERE user_id = ?")
      .all(auth.user.id);
    const noteByMission = new Map(notes.map((row) => [row.mission_id, row.content ?? ""]));

    const unlockedDays = new Set(dayNumbers);
    const missions = conn
      .prepare("SELECT * FROM v_missions WHERE is_published = 1 ORDER BY day_number ASC")
      .all()
      .filter((mission) => unlockedDays.has(Number(mission.day_number)));

    const signs = missions.flatMap((mission) => {
      const day = Number(mission.day_number);
      const rows = conn
        .prepare("SELECT * FROM v_mission_signs WHERE mission_id = ? ORDER BY order_index ASC")
        .all(mission.id);
      const category = CATEGORY_BY_DAY[day] ?? "Geral";
      const keywords = KEYWORDS_BY_DAY[day] ?? "";

      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        videoUrl: row.video_url,
        executionTips: row.execution_tips ?? "",
        linguisticNotes: row.linguistic_notes ?? "",
        orderIndex: Number(row.order_index),
        category,
        keywords,
        mission: {
          id: mission.id,
          dayNumber: day,
          title: mission.title,
        },
        note: (noteByMission.get(mission.id) ?? "").trim(),
        completedAt: missionInfo.get(mission.id)?.completed_at ?? null,
      }));
    });

    return { days: dayNumbers, categories: [...new Set(signs.map((s) => s.category))], signs };
  });
}
