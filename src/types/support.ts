/**
 * Tipos da Central de Suporte do aluno (feedback_tickets).
 *
 * As categorias espelham o CHECK da tabela `feedback_tickets` e o
 * `TICKET_CATEGORIES` de `server/admin-service.mjs`.
 */
export const TICKET_CATEGORIES = [
  "duvida_libras",
  "problema_video",
  "sugestao",
  "outro",
] as const;

export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export type TicketStatus = "aberto" | "em_analise" | "resolvido";

export interface SupportTicket {
  id: string;
  category: TicketCategory;
  message: string;
  status: TicketStatus;
  missionDay: number | null;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTicketInput {
  category: TicketCategory;
  message: string;
  missionDay?: number | null;
}
