/**
 * Contratos da Área Administrativa.
 *
 * Espelham as respostas de /api/admin (server/admin-api.mjs + admin-service.mjs).
 * Todos os endpoints exigem sessão com `role === 'admin'` no SQLite.
 */
import type { IsoDateTime, MissionSign, UserRole, Uuid } from "./libras";

/* ------------------------------------------------------------------ */
/* Visão geral                                                         */
/* ------------------------------------------------------------------ */

export interface AdminFunnelDay {
  day: number;
  label: string;
  completed: number;
  percent: number;
}

export interface AdminOverview {
  totalStudents: number;
  studentCount: number;
  payingStudents: number;
  blockedStudents: number;
  newLast7Days: number;
  growthPercent: number;
  activeStudents: number;
  /** % de alunos que concluíram a Missão 07. */
  completionRate: number;
  completedAll: number;
  aiMessages: number;
  aiTokens: number;
  aiEstimatedCost: number;
  openTickets: number;
  analyzingTickets: number;
  totalTickets: number;
  funnel: AdminFunnelDay[];
  totalDays: number;
}

export type ActivityKind =
  | "mission_completed"
  | "ticket_created"
  | "plan_changed"
  | "role_changed"
  | "progress_reset"
  | "user_blocked"
  | "user_unblocked"
  | "content_review"
  | "mission_updated"
  | "sign_created"
  | "sign_updated"
  | "sign_deleted"
  | "ticket_updated";

export interface AdminActivity {
  id: string;
  kind: ActivityKind | string;
  message: string;
  createdAt: IsoDateTime;
}

export interface AdminOverviewResponse {
  overview: AdminOverview;
  activity: AdminActivity[];
}

/* ------------------------------------------------------------------ */
/* Alunos                                                              */
/* ------------------------------------------------------------------ */

export type ProfilePlan = "free" | "paid" | "pro";
export type StudentProgressStatus = "started" | "in_progress" | "completed";

export interface AdminStudent {
  id: Uuid;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  role: UserRole;
  plan: ProfilePlan;
  isActive: boolean;
  currentDay: number;
  dayLabel: string;
  progressPercent: number;
  progressStatus: StudentProgressStatus;
  /** Missões concluídas (0..7). */
  completedMissions: number;
  completionPercent: number;
  lastLoginAt: IsoDateTime | null;
  createdAt: IsoDateTime;
}

export interface AdminStudentProgressItem {
  dayNumber: number;
  title: string;
  status: "not_started" | "in_progress" | "completed";
  completedAt: IsoDateTime | null;
  reflectionNotes: string;
}

export interface AdminStudentNote {
  dayNumber: number;
  content: string;
  updatedAt: IsoDateTime;
}

export interface AdminAiConversationItem {
  id: Uuid;
  question: string;
  answer: string;
  feedback: "up" | "down" | null;
  tokensUsed: number;
  missionDay: number | null;
  missionTitle: string;
  createdAt: IsoDateTime;
}

export interface AdminStudentDetails {
  student: AdminStudent;
  progress: AdminStudentProgressItem[];
  notes: AdminStudentNote[];
  conversations: AdminAiConversationItem[];
}

/* ------------------------------------------------------------------ */
/* Conteúdo                                                            */
/* ------------------------------------------------------------------ */

export interface AdminMission {
  id: Uuid;
  dayNumber: number;
  title: string;
  subtitle: string;
  objective: string;
  estimatedTimeMinutes: number;
  orderIndex: number;
  isPublished: boolean;
  createdAt: IsoDateTime;
  signs: MissionSign[];
}

export interface UpdateMissionInput {
  title?: string;
  subtitle?: string;
  objective?: string;
  estimatedTimeMinutes?: number;
  isPublished?: boolean;
}

export interface UpsertSignInput {
  name?: string;
  videoUrl?: string;
  executionTips?: string;
  linguisticNotes?: string;
}

/* ------------------------------------------------------------------ */
/* Logs de IA                                                          */
/* ------------------------------------------------------------------ */

export interface AdminAiMessage {
  id: Uuid;
  userId: Uuid;
  userName: string;
  userEmail: string;
  missionId: Uuid | null;
  missionDay: number | null;
  missionTitle: string;
  question: string;
  answer: string;
  tokensUsed: number;
  latencyMs: number;
  status: "ok" | "error";
  feedback: "up" | "down" | null;
  createdAt: IsoDateTime;
}

export interface AdminAiStats {
  last24h: number;
  last7d: number;
  total: number;
  errorRate: number;
  avgLatencyMs: number;
  tokens: number;
  estimatedCost: number;
  negativeFeedback: number;
  positiveFeedback: number;
}

export interface AdminAiLogsResponse {
  messages: AdminAiMessage[];
  stats: AdminAiStats;
}

/* ------------------------------------------------------------------ */
/* Suporte                                                             */
/* ------------------------------------------------------------------ */

export type TicketCategory = "duvida_libras" | "problema_video" | "sugestao" | "outro";
export type TicketStatus = "aberto" | "em_analise" | "resolvido";

export interface AdminTicket {
  id: Uuid;
  userId: Uuid;
  userName: string;
  userEmail: string;
  userAvatarUrl: string | null;
  category: TicketCategory;
  message: string;
  status: TicketStatus;
  adminNotes: string;
  missionDay: number | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface AdminTicketsResponse {
  tickets: AdminTicket[];
  counts: Record<TicketStatus, number>;
}
