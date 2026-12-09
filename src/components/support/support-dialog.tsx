/**
 * SupportDialog — Central de Suporte do aluno.
 *
 * Abre um modal com:
 *   - seletor de categoria (dúvida de Libras, problema com vídeo, sugestão, outro);
 *   - campo de mensagem (mín. 5 caracteres, igual à validação do backend);
 *   - envio via POST /api/app/support (identidade vem do Bearer no servidor);
 *   - histórico dos próprios chamados, com status e resposta da equipe.
 *
 * Nada aqui decide permissão: o servidor sempre resolve o `user_id` pelo
 * token, então o aluno só lista e cria os próprios tickets.
 */
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleDot, Clock, Loader2, MessageSquare, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/contexts/toast-context";
import { createSupportTicket, listSupportTickets } from "@/services/libras-service";
import { getErrorMessage } from "@/lib/auth-api";
import {
  TICKET_CATEGORIES,
  type SupportTicket,
  type TicketCategory,
  type TicketStatus,
} from "@/types/support";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<TicketCategory, string> = {
  duvida_libras: "Dúvida de Libras",
  problema_video: "Problema com vídeo",
  sugestao: "Sugestão",
  outro: "Outro assunto",
};

const STATUS_META: Record<
  TicketStatus,
  { label: string; icon: typeof CheckCircle2; className: string }
> = {
  aberto: {
    label: "Aberto",
    icon: CircleDot,
    className: "text-accent-hover dark:text-accent",
  },
  em_analise: {
    label: "Em análise",
    icon: Clock,
    className: "text-primary-dark dark:text-primary",
  },
  resolvido: {
    label: "Resolvido",
    icon: CheckCircle2,
    className: "text-success",
  },
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export interface SupportDialogProps {
  open: boolean;
  onClose: () => void;
  /** Dia da missão atual, usado como contexto do chamado (opcional). */
  missionDay?: number | null;
}

export function SupportDialog({ open, onClose, missionDay = null }: SupportDialogProps) {
  const toast = useToast();
  const [category, setCategory] = useState<TicketCategory>("duvida_libras");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      setTickets(await listSupportTickets());
    } catch {
      // Silencioso: o histórico é secundário ao formulário.
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void loadHistory();
  }, [open, loadHistory]);

  const trimmed = message.trim();
  const canSend = trimmed.length >= 5 && !sending;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSend) return;
    setSending(true);
    try {
      const ticket = await createSupportTicket({
        category,
        message: trimmed,
        missionDay,
      });
      setTickets((current) => [ticket, ...current]);
      setMessage("");
      toast.success("Mensagem enviada! A equipe responde em breve.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Fale com a equipe"
      description="Conte o que aconteceu — respondemos por aqui e no e-mail da sua conta."
      placement="bottom"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <fieldset>
          <legend className="mb-2 text-label uppercase text-content-muted">
            Assunto
          </legend>
          <div className="flex flex-wrap gap-2">
            {TICKET_CATEGORIES.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={category === value}
                onClick={() => setCategory(value)}
                className={cn(
                  "min-h-touch rounded-full border px-4 text-sm font-semibold transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  category === value
                    ? "border-primary bg-primary text-white"
                    : "border-line bg-surface-card text-content hover:bg-surface-muted",
                )}
              >
                {CATEGORY_LABELS[value]}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <label
            htmlFor="support-message"
            className="mb-2 block text-label uppercase text-content-muted"
          >
            Mensagem
          </label>
          <textarea
            id="support-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="Descreva sua dúvida ou problema…"
            className="w-full resize-none rounded-xl border border-line bg-surface-card px-4 py-3 text-guidance text-content placeholder:text-content-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
          <div className="mt-1 flex items-center justify-between text-[12px] text-content-muted">
            <span>
              {missionDay ? `Contexto: dia ${missionDay} do desafio` : "Sem contexto de missão"}
            </span>
            <span className="tabular-nums">{message.length}/2000</span>
          </div>
        </div>

        <Button
          type="submit"
          fullWidth
          disabled={!canSend}
          leftIcon={
            sending ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
            ) : (
              <Send aria-hidden />
            )
          }
        >
          {sending ? "Enviando…" : "Enviar mensagem"}
        </Button>
      </form>

      <section aria-labelledby="support-history-title" className="mt-6 space-y-2">
        <h3
          id="support-history-title"
          className="flex items-center gap-2 text-label uppercase text-content-muted"
        >
          <MessageSquare className="h-4 w-4" aria-hidden />
          Seus chamados
        </h3>

        {loadingHistory && tickets.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-content-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Carregando…
          </p>
        ) : tickets.length === 0 ? (
          <p className="text-sm text-content-muted">
            Você ainda não enviou nenhum chamado.
          </p>
        ) : (
          <ul className="space-y-2">
            {tickets.map((ticket) => {
              const meta = STATUS_META[ticket.status] ?? STATUS_META.aberto;
              const StatusIcon = meta.icon;
              return (
                <li
                  key={ticket.id}
                  className="rounded-xl border border-line bg-surface-muted px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-content">
                      {CATEGORY_LABELS[ticket.category] ?? "Outro assunto"}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 text-[12px] font-semibold",
                        meta.className,
                      )}
                    >
                      <StatusIcon className="h-3.5 w-3.5" aria-hidden />
                      {meta.label}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-sm text-content">
                    {ticket.message}
                  </p>
                  {ticket.adminNotes ? (
                    <p className="mt-1.5 rounded-lg bg-surface-card px-2.5 py-2 text-[13px] text-content">
                      <span className="font-semibold text-primary-dark dark:text-primary">
                        Equipe:{" "}
                      </span>
                      {ticket.adminNotes}
                    </p>
                  ) : null}
                  <p className="mt-1 text-[11px] text-content-muted">
                    {formatDate(ticket.createdAt)}
                    {ticket.missionDay ? ` · Dia ${ticket.missionDay}` : ""}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </Dialog>
  );
}
