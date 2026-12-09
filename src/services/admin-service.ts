/**
 * Cliente HTTP da Área Administrativa (/api/admin).
 *
 * Envia sempre o Bearer token da sessão; o backend valida `role === 'admin'`
 * em cada requisição. Erros 403 são propagados como ApiError para o layout
 * redirecionar o usuário comum de volta ao /dashboard.
 */
import { ApiError, getStoredToken } from "../lib/auth-api";
import type { UserRole, Uuid } from "../types/libras";
import type {
  AdminAiLogsResponse,
  AdminMission,
  AdminOverviewResponse,
  AdminStudent,
  AdminStudentDetails,
  AdminTicket,
  AdminTicketsResponse,
  ProfilePlan,
  TicketCategory,
  TicketStatus,
  UpdateMissionInput,
  UpsertSignInput,
} from "../types/admin";

const ADMIN_BASE = "/api/admin";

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
    response = await fetch(`${ADMIN_BASE}${path}`, {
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

const enc = encodeURIComponent;

/* ------------------------------ Visão geral ------------------------------ */

export function getAdminOverview(): Promise<AdminOverviewResponse> {
  return request<AdminOverviewResponse>("/overview");
}

/* ------------------------------- Alunos ---------------------------------- */

export async function listStudents(): Promise<AdminStudent[]> {
  const { students } = await request<{ students: AdminStudent[] }>("/students");
  return students;
}

export function getStudentDetails(studentId: Uuid): Promise<AdminStudentDetails> {
  return request<AdminStudentDetails>(`/students/${enc(studentId)}`);
}

export function setStudentRole(studentId: Uuid, role: UserRole): Promise<unknown> {
  return request(`/students/${enc(studentId)}/role`, { method: "PATCH", body: { role } });
}

export function setStudentPlan(studentId: Uuid, plan: ProfilePlan): Promise<unknown> {
  return request(`/students/${enc(studentId)}/plan`, { method: "PATCH", body: { plan } });
}

export function setStudentActive(studentId: Uuid, isActive: boolean): Promise<unknown> {
  return request(`/students/${enc(studentId)}/active`, {
    method: "PATCH",
    body: { isActive },
  });
}

export async function resetStudentProgress(studentId: Uuid) {
  const { result } = await request<{
    result: { deletedProgress: number; deletedNotes: number; deletedSaved: number };
  }>(`/students/${enc(studentId)}/reset-progress`, { method: "POST" });
  return result;
}

/* ------------------------------- Conteúdo -------------------------------- */

export async function getAdminMissions(): Promise<AdminMission[]> {
  const { missions } = await request<{ missions: AdminMission[] }>("/content");
  return missions;
}

export async function updateMission(
  missionId: Uuid,
  input: UpdateMissionInput,
): Promise<AdminMission> {
  const { mission } = await request<{ mission: AdminMission }>(`/missions/${enc(missionId)}`, {
    method: "PATCH",
    body: input,
  });
  return mission;
}

export async function createSign(
  missionId: Uuid,
  input: UpsertSignInput,
): Promise<AdminMission["signs"][number]> {
  const { sign } = await request<{ sign: AdminMission["signs"][number] }>(
    `/missions/${enc(missionId)}/signs`,
    { method: "POST", body: input },
  );
  return sign;
}

export async function updateSign(
  signId: Uuid,
  input: UpsertSignInput,
): Promise<AdminMission["signs"][number]> {
  const { sign } = await request<{ sign: AdminMission["signs"][number] }>(
    `/signs/${enc(signId)}`,
    { method: "PATCH", body: input },
  );
  return sign;
}

export function deleteSign(signId: Uuid): Promise<unknown> {
  return request(`/signs/${enc(signId)}`, { method: "DELETE" });
}

export function moveSign(signId: Uuid, direction: "up" | "down"): Promise<unknown> {
  return request(`/signs/${enc(signId)}/move`, { method: "POST", body: { direction } });
}

/* ------------------------------- Logs de IA ------------------------------ */

export function getAiLogs(
  filters: { negative?: boolean; feedback?: "up" | "down"; status?: "ok" | "error" } = {},
): Promise<AdminAiLogsResponse> {
  const params = new URLSearchParams();
  if (filters.negative) params.set("negative", "1");
  if (filters.feedback) params.set("feedback", filters.feedback);
  if (filters.status) params.set("status", filters.status);
  const query = params.toString();
  return request<AdminAiLogsResponse>(`/ai-logs${query ? `?${query}` : ""}`);
}

/* -------------------------------- Suporte -------------------------------- */

export function getTickets(
  filters: { status?: TicketStatus; category?: TicketCategory; search?: string } = {},
): Promise<AdminTicketsResponse> {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.category) params.set("category", filters.category);
  if (filters.search) params.set("search", filters.search);
  const query = params.toString();
  return request<AdminTicketsResponse>(`/tickets${query ? `?${query}` : ""}`);
}

export async function updateTicket(
  ticketId: Uuid,
  input: { status?: TicketStatus; adminNotes?: string },
): Promise<AdminTicket> {
  const { ticket } = await request<{ ticket: AdminTicket }>(`/tickets/${enc(ticketId)}`, {
    method: "PATCH",
    body: input,
  });
  return ticket;
}
