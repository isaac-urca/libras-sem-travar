/**
 * Dados de demonstração do Desafio 7 Dias.
 * Nesta etapa são estáticos: nenhuma persistência/banco é usada.
 */

export type MissionStatus = "available" | "in-progress" | "completed" | "locked";

export interface Mission {
  id: number;
  day: number;
  title: string;
  subtitle: string;
  durationMin: number;
  status: MissionStatus;
  signs: string[];
}

export const MISSIONS: Mission[] = [
  {
    id: 1,
    day: 1,
    title: "Primeiros contatos",
    subtitle: "Saudações e apresentações essenciais",
    durationMin: 5,
    status: "available",
    signs: ["Oi", "Tudo bem?", "Meu nome é…"],
  },
  {
    id: 2,
    day: 2,
    title: "Cumprimentos do dia a dia",
    subtitle: "Bom dia, boa tarde e boa noite",
    durationMin: 5,
    status: "locked",
    signs: ["Bom dia", "Boa tarde", "Boa noite"],
  },
  {
    id: 3,
    day: 3,
    title: "Família e pessoas",
    subtitle: "Quem faz parte da sua vida",
    durationMin: 6,
    status: "locked",
    signs: ["Mãe", "Pai", "Amigo"],
  },
  {
    id: 4,
    day: 4,
    title: "Pedidos e gentileza",
    subtitle: "Por favor, obrigado e desculpa",
    durationMin: 5,
    status: "locked",
    signs: ["Por favor", "Obrigado", "Desculpa"],
  },
  {
    id: 5,
    day: 5,
    title: "Perguntas simples",
    subtitle: "Como, onde e quando",
    durationMin: 6,
    status: "locked",
    signs: ["Onde?", "Como?", "Quando?"],
  },
  {
    id: 6,
    day: 6,
    title: "Emoções e sentimentos",
    subtitle: "Expressar o que você sente",
    durationMin: 5,
    status: "locked",
    signs: ["Feliz", "Triste", "Cansado"],
  },
  {
    id: 7,
    day: 7,
    title: "Conversa completa",
    subtitle: "Junte tudo em um diálogo real",
    durationMin: 7,
    status: "locked",
    signs: ["Diálogo guiado"],
  },
];

/**
 * Resolve a missão por identificadores usados nas rotas:
 *  - número do dia (1..7) — rota curta `/missoes/1`
 *  - id da missão no SQLite (UUID) — o Dashboard navega com o id real
 *
 * O UUID não é decodificável no cliente, então devolvemos `undefined` e a
 * página decide como se apresentar nesse caso.
 */
export function getMissionById(id: string | number | undefined): Mission | undefined {
  if (id === undefined || id === null) return undefined;

  // UUID (ou qualquer chave não numérica): não há mapa no cliente.
  const numeric = Number(id);
  if (!Number.isFinite(numeric)) return undefined;

  // `id` numérico legado (1..7) ou número do dia.
  return (
    MISSIONS.find((mission) => mission.id === numeric) ??
    MISSIONS.find((mission) => mission.day === numeric)
  );
}

/** Rota canônica de uma missão (usa o id real quando conhecido). */
export function getMissionPath(missionId: string | number | undefined): string {
  return `/missoes/${missionId ?? 1}`;
}

/** Progresso simulado da jornada (será conectado ao backend no futuro). */
export const JOURNEY_PROGRESS = {
  completedDays: 0,
  totalDays: 7,
  practicedSigns: 0,
  practiceMinutes: 0,
  currentStreak: 1,
};

export interface SignItem {
  id: string;
  label: string;
  category: string;
  practicedOn?: string;
}

/** Sinais "estudados" simulados para a biblioteca de revisão. */
export const STUDIED_SIGNS: SignItem[] = [
  { id: "oi", label: "Oi", category: "Saudações" },
  { id: "tudo-bem", label: "Tudo bem?", category: "Saudações" },
  { id: "meu-nome", label: "Meu nome é…", category: "Apresentação" },
  { id: "bom-dia", label: "Bom dia", category: "Cumprimentos" },
  { id: "obrigado", label: "Obrigado", category: "Gentileza" },
  { id: "por-favor", label: "Por favor", category: "Gentileza" },
];

export const SUGGESTED_SIGNS: SignItem[] = [
  { id: "boa-tarde", label: "Boa tarde", category: "Cumprimentos" },
  { id: "boa-noite", label: "Boa noite", category: "Cumprimentos" },
  { id: "feliz", label: "Feliz", category: "Emoções" },
  { id: "cansado", label: "Cansado", category: "Emoções" },
  { id: "amigo", label: "Amigo", category: "Pessoas" },
  { id: "familia", label: "Família", category: "Pessoas" },
];
