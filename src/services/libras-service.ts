/**
 * Cliente HTTP dos serviços de conteúdo/progresso (SQLite).
 *
 * Todas as chamadas vão para /api/app e exigem sessão (Bearer token salvo
 * pelo auth-api). A identidade do usuário NUNCA é enviada pelo cliente: o
 * servidor resolve o `user_id` a partir do token validado — é isso que faz
 * as regras de acesso (RLS) valerem.
 *
 * Serviços disponíveis:
 *   getMissionsWithUserProgress()  → 7 missões ordenadas por dia + progresso
 *   getMissionDetails(missionId)   → missão + sinais + práticas + progresso
 *   startMission(missionId)        → marca como "em andamento"
 *   completeMission(missionId, {notes}) → conclui e avança a jornada
 *   getMissionNote / saveMissionNote / deleteMissionNote → CRUD das notas
 *   getReviewCatalog()             → sinais das missões concluídas
 *   toggleSaveSign(signId)         → adiciona/remove sinal da revisão
 *   listSavedSigns()               → sinais salvos com contexto da missão
 *   getProgressSummary()           → resumo da jornada
 *   getProfile() / updateProfile(input) → perfil do usuário logado
 *   listSupportTickets() / createSupportTicket(input) → Central de Suporte
 */
import { getStoredToken, ApiError } from "../lib/auth-api";
import type { CreateTicketInput, SupportTicket } from "../types/support";
import type {
  CompleteMissionResult,
  DeleteMissionNoteResult,
  MissionNote,
  MissionWithContent,
  MissionWithProgress,
  Profile,
  ProgressSummary,
  ReviewCatalog,
  SaveMissionNoteResult,
  SavedSignItem,
  ToggleSaveSignResult,
  UpdateProfileInput,
  UserMissionProgress,
} from "../types/libras";

const APP_BASE = "/api/app";

const NETWORK_MESSAGE =
  "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";

async function request<T>(
  path: string,
  { method = "GET", body }: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = getStoredToken();
  if (!token) {
    throw new ApiError("unauthorized", "Sua sessão expirou. Entre novamente.", 401);
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`${APP_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("network_error", NETWORK_MESSAGE);
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const error = (payload as { error?: { code?: string; message?: string } })?.error;
    throw new ApiError(
      (error?.code as never) ?? (response.status >= 500 ? "server_error" : "network_error"),
      error?.message ?? NETWORK_MESSAGE,
      response.status,
    );
  }

  return payload as T;
}

/* ------------------------------------------------------------------ */
/* Missões e progresso                                                 */
/* ------------------------------------------------------------------ */

/** As missões publicadas, ordenadas por `dayNumber`, com o progresso do aluno. */
export async function getMissionsWithUserProgress(): Promise<MissionWithProgress[]> {
  const { missions } = await request<{ missions: MissionWithProgress[] }>("/missions");
  return missions;
}

/** Missão completa: sinais em vídeo, práticas e progresso. */
export async function getMissionDetails(missionId: string): Promise<MissionWithContent> {
  const { mission } = await request<{ mission: MissionWithContent }>(
    `/missions/${encodeURIComponent(missionId)}`,
  );
  return mission;
}

/** Registra que o aluno começou a missão (idempotente). */
export async function startMission(missionId: string): Promise<UserMissionProgress> {
  const { progress } = await request<{ progress: UserMissionProgress }>(
    `/missions/${encodeURIComponent(missionId)}/start`,
    { method: "POST" },
  );
  return progress;
}

/**
 * Registra ou atualiza a conclusão da missão e avança `currentDay`.
 * Idempotente: chamar de novo não duplica o progresso.
 */
export async function completeMission(
  missionId: string,
  options: { notes?: string } = {},
): Promise<CompleteMissionResult> {
  return request<CompleteMissionResult>(
    `/missions/${encodeURIComponent(missionId)}/complete`,
    { method: "POST", body: { notes: options.notes } },
  );
}

/* ------------------------------------------------------------------ */
/* Anotações pessoais do aluno (CRUD)                                  */
/* ------------------------------------------------------------------ */

/** Nota pessoal do aluno para uma missão (null quando ainda não há). */
export async function getMissionNote(missionId: string): Promise<MissionNote | null> {
  const { note } = await request<{ note: MissionNote | null }>(
    `/missions/${encodeURIComponent(missionId)}/note`,
  );
  return note;
}

/** Cria ou edita a nota (texto vazio remove o registro). */
export async function saveMissionNote(
  missionId: string,
  content: string,
): Promise<SaveMissionNoteResult> {
  return request<SaveMissionNoteResult>(`/missions/${encodeURIComponent(missionId)}/note`, {
    method: "PUT",
    body: { content },
  });
}

/** Exclui a nota da missão (idempotente). */
export async function deleteMissionNote(missionId: string): Promise<DeleteMissionNoteResult> {
  return request<DeleteMissionNoteResult>(`/missions/${encodeURIComponent(missionId)}/note`, {
    method: "DELETE",
  });
}

/* ------------------------------------------------------------------ */
/* Revisão rápida de sinais                                            */
/* ------------------------------------------------------------------ */

/** Catálogo com os sinais das missões já concluídas. */
export async function getReviewCatalog(): Promise<ReviewCatalog> {
  return request<ReviewCatalog>("/review");
}

/* ------------------------------------------------------------------ */
/* Sinais salvos (revisão rápida)                                      */
/* ------------------------------------------------------------------ */

/** Adiciona ou remove o sinal da lista pessoal de revisão. */
export async function toggleSaveSign(signId: string): Promise<ToggleSaveSignResult> {
  return request<ToggleSaveSignResult>(`/signs/${encodeURIComponent(signId)}/save`, {
    method: "POST",
  });
}

/** Lista os sinais salvos pelo usuário, com contexto de missão. */
export async function listSavedSigns(): Promise<SavedSignItem[]> {
  const { signs } = await request<{ signs: SavedSignItem[] }>("/saved-signs");
  return signs;
}

/* ------------------------------------------------------------------ */
/* Resumo e perfil                                                     */
/* ------------------------------------------------------------------ */

/** Contadores da jornada (total, concluídas, em andamento, favoritos, dia). */
export async function getProgressSummary(): Promise<ProgressSummary> {
  const { summary } = await request<{ summary: ProgressSummary }>("/progress");
  return summary;
}

/** Perfil do usuário autenticado. */
export async function getProfile(): Promise<Profile> {
  const { profile } = await request<{ profile: Profile }>("/profile");
  return profile;
}

/** Atualiza nome, avatar e dia atual (role só é aceito para admin). */
export async function updateProfile(input: UpdateProfileInput): Promise<Profile> {
  const { profile } = await request<{ profile: Profile }>("/profile", {
    method: "PATCH",
    body: input,
  });
  return profile;
}

/* ------------------------------------------------------------------ */
/* Central de Suporte                                                  */
/* ------------------------------------------------------------------ */

/** Chamados abertos pelo próprio aluno, do mais recente ao mais antigo. */
export async function listSupportTickets(): Promise<SupportTicket[]> {
  const { tickets } = await request<{ tickets: SupportTicket[] }>("/support");
  return tickets;
}

/** Abre um chamado (categoria + mensagem + contexto opcional do dia). */
export async function createSupportTicket(
  input: CreateTicketInput,
): Promise<SupportTicket> {
  const { ticket } = await request<{ ticket: SupportTicket }>("/support", {
    method: "POST",
    body: input,
  });
  return ticket;
}

/** Namespace único para quem preferir importar tudo de um objeto. */
export const librasService = {
  getMissionsWithUserProgress,
  getMissionDetails,
  startMission,
  completeMission,
  getMissionNote,
  saveMissionNote,
  deleteMissionNote,
  getReviewCatalog,
  toggleSaveSign,
  listSavedSigns,
  getProgressSummary,
  getProfile,
  updateProfile,
  listSupportTickets,
  createSupportTicket,
};
