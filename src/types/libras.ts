/**
 * Contratos de dados do desafio "Libras Sem Travar".
 *
 * Espelham o schema SQLite (server/schema.mjs) e o formato devolvido pela API
 * de conteúdo/progresso (/api/app). A API expõe camelCase e booleanos
 * nativos; o banco usa snake_case e 0/1 — a conversão acontece só no servidor.
 *
 * Datas são strings ISO-8601 em UTC (ex.: "2026-12-08T14:03:22.812Z").
 */

export type IsoDateTime = string;
export type Uuid = string;

/* ------------------------------------------------------------------ */
/* Enums                                                               */
/* ------------------------------------------------------------------ */

/** Papel do usuário no sistema (profiles.role). */
export type UserRole = "user" | "admin";

/** Situação do aluno em uma missão (user_mission_progress.status). */
export type MissionStatus = "not_started" | "in_progress" | "completed";

/* ------------------------------------------------------------------ */
/* Tabelas                                                             */
/* ------------------------------------------------------------------ */

/** profiles — perfil do aluno, criado automaticamente no cadastro. */
export interface Profile {
  id: Uuid;
  fullName: string;
  avatarUrl: string | null;
  role: UserRole;
  /** 1..7 = dia atual da jornada; 0 = antes do Dia 01; 8 = jornada concluída. */
  currentDay: number;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

/** missions — uma missão por dia do desafio. */
export interface Mission {
  id: Uuid;
  dayNumber: number;
  title: string;
  subtitle: string;
  objective: string;
  estimatedTimeMinutes: number;
  orderIndex: number;
  isPublished: boolean;
  createdAt: IsoDateTime;
}

/** mission_signs — sinal em vídeo de uma missão. */
export interface MissionSign {
  id: Uuid;
  missionId: Uuid;
  name: string;
  videoUrl: string;
  executionTips: string;
  linguisticNotes: string;
  orderIndex: number;
  createdAt: IsoDateTime;
}

/** mission_practices — atividade prática de uma missão. */
export interface MissionPractice {
  id: Uuid;
  missionId: Uuid;
  title: string;
  scenarioPrompt: string;
  instruction: string;
  orderIndex: number;
  createdAt: IsoDateTime;
}

/** user_mission_progress — progresso do aluno em uma missão (único por par). */
export interface UserMissionProgress {
  id: Uuid;
  userId: Uuid;
  missionId: Uuid;
  status: MissionStatus;
  completedAt: IsoDateTime | null;
  reflectionNotes: string | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

/** user_saved_signs — sinal salvo para revisão rápida (único por par). */
export interface UserSavedSign {
  id: Uuid;
  userId: Uuid;
  signId: Uuid;
  createdAt: IsoDateTime;
}

/** mission_notes — caderno pessoal do aluno (único por par user+mission). */
export interface MissionNote {
  id: Uuid;
  userId: Uuid;
  missionId: Uuid;
  content: string;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

/* ------------------------------------------------------------------ */
/* Tipos auxiliares (joins / payloads da API)                          */
/* ------------------------------------------------------------------ */

/** Sinal com indicação de favorito para o usuário atual. */
export interface MissionSignWithSaved extends MissionSign {
  isSaved: boolean;
}

/** Missão + progresso do usuário (lista /missions). */
export interface MissionWithProgress extends Mission {
  status: MissionStatus;
  userProgress: UserMissionProgress | null;
  isSaved: boolean;
}

/** Missão completa (detalhe /missions/:id). */
export interface MissionWithContent extends Mission {
  status: MissionStatus;
  signs: MissionSignWithSaved[];
  practices: MissionPractice[];
  /** Nota pessoal do aluno para a missão (null quando não há). */
  note: string | null;
  userProgress: UserMissionProgress | null;
}

/** Item da lista de sinais salvos (/saved-signs). */
export interface SavedSignItem {
  id: Uuid;
  savedAt: IsoDateTime;
  sign: Omit<MissionSign, "createdAt" | "missionId">;
  mission: Pick<Mission, "id" | "dayNumber" | "title">;
}

/** Resumo da jornada exibido na tela de progresso. */
export interface ProgressSummary {
  totalMissions: number;
  completedMissions: number;
  inProgressMissions: number;
  savedSigns: number;
  currentDay: number;
}

/** Resultado de POST /missions/:id/complete. */
export interface CompleteMissionResult {
  progress: UserMissionProgress;
  currentDay: number;
  completedMissions: number;
}

/** Resultado de POST /signs/:signId/save. */
export interface ToggleSaveSignResult {
  saved: boolean;
  signId: Uuid;
  record?: UserSavedSign;
}

/** Resultado de PUT /missions/:id/note. */
export interface SaveMissionNoteResult {
  note: MissionNote | null;
  deleted: boolean;
}

/** Resultado de DELETE /missions/:id/note. */
export interface DeleteMissionNoteResult {
  deleted: boolean;
  missionId: Uuid;
}

/** Sinal desbloqueado, como aparece no catálogo de revisão. */
export interface ReviewSign {
  id: Uuid;
  name: string;
  videoUrl: string;
  executionTips: string;
  linguisticNotes: string;
  orderIndex: number;
  /** Categoria temática derivada do dia (Apresentação, Família…). */
  category: string;
  /** Palavras-chave extras para a busca textual. */
  keywords: string;
  mission: Pick<Mission, "id" | "dayNumber" | "title">;
  /** Nota pessoal salva pelo aluno na missão de origem. */
  note: string;
  completedAt: IsoDateTime | null;
}

/** Resposta de GET /review. */
export interface ReviewCatalog {
  days: number[];
  categories: string[];
  signs: ReviewSign[];
}

/** Campos editáveis do próprio perfil (role só para admin). */
export interface UpdateProfileInput {
  fullName?: string;
  avatarUrl?: string | null;
  currentDay?: number;
  /** Ignorado/rejeitado para usuários comuns. */
  role?: UserRole;
}
