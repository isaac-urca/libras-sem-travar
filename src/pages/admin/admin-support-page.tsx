import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Inbox,
  Loader2,
  MessageCircle,
  Save,
  Search,
  Timer,
  UserRound,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/contexts/toast-context";
import { getErrorMessage } from "@/lib/auth-api";
import { getTickets, updateTicket } from "@/services/admin-service";
import type {
  AdminTicket,
  AdminTicketsResponse,
  TicketCategory,
  TicketStatus,
} from "@/types/admin";
import {
  TICKET_CATEGORY_LABELS,
  SkeletonTable,
  formatDateTime,
  relativeTime,
} from "@/components/admin/admin-ui";
import { cn } from "@/lib/utils";

const STATUS_META: Record<TicketStatus, { label: string; className: string }> = {
  aberto: { label: "Aberto", className: "text-red-600 dark:text-red-400" },
  em_analise: { label: "Em análise", className: "text-amber-700 dark:text-amber-300" },
  resolvido: { label: "Resolvido", className: "text-emerald-700 dark:text-emerald-300" },
};

const CATEGORY_ICON: Record<TicketCategory, string> = {
  duvida_libras: "🤟",
  problema_video: "🎥",
  sugestao: "💡",
  outro: "💬",
};

function TicketCard({ ticket }: { ticket: AdminTicket }) {
  const toast = useToast();
  const [notes, setNotes] = useState(ticket.adminNotes);
  const [status, setStatus] = useState<TicketStatus>(ticket.status);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setNotes(ticket.adminNotes);
    setStatus(ticket.status);
  }, [ticket.adminNotes, ticket.status]);

  const dirty = notes !== ticket.adminNotes || status !== ticket.status;

  async function handleSave() {
    setBusy(true);
    try {
      const updates: { status?: TicketStatus; adminNotes?: string } = {};
      if (status !== ticket.status) updates.status = status;
      if (notes !== ticket.adminNotes) updates.adminNotes = notes;
      await updateTicket(ticket.id, updates);
      toast.success("Ticket atualizado.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function quickResolve() {
    setBusy(true);
    try {
      await updateTicket(ticket.id, { status: "resolvido" });
      setStatus("resolvido");
      toast.success("Ticket marcado como resolvido.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card noPadding className="overflow-hidden">
      <div className="flex flex-wrap items-start gap-3 border-b border-line p-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-sm font-bold text-content-muted">
          {ticket.userAvatarUrl ? (
            <img src={ticket.userAvatarUrl} alt="" className="h-full w-full rounded-full object-cover" />
          ) : (
            (ticket.userName.charAt(0) || "U").toUpperCase()
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-sm font-semibold text-content">{ticket.userName}</p>
            <span className="text-[11px] text-content-muted">{ticket.userEmail}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <Badge variant="muted">
              {CATEGORY_ICON[ticket.category]} {TICKET_CATEGORY_LABELS[ticket.category]}
            </Badge>
            {ticket.missionDay ? (
              <Badge variant="outline">Dia {String(ticket.missionDay).padStart(2, "0")}</Badge>
            ) : null}
            <span className="text-[11px] text-content-muted">{relativeTime(ticket.createdAt)}</span>
          </div>
        </div>
        <span className={cn("rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-semibold", STATUS_META[status].className)}>
          {STATUS_META[status].label}
        </span>
      </div>

      <div className="space-y-3 p-3">
        <p className="whitespace-pre-wrap text-sm text-content">{ticket.message}</p>

        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(STATUS_META) as TicketStatus[]).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatus(value)}
              className={cn(
                "rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                status === value
                  ? "bg-primary text-white"
                  : "bg-surface-muted text-content-muted hover:text-content",
              )}
            >
              {STATUS_META[value].label}
            </button>
          ))}
        </div>

        <label className="block">
          <span className="mb-1.5 block text-[12px] font-semibold text-content">Anotações internas</span>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Resposta enviada, encaminhamento pedagógico…"
            className="min-h-[72px] w-full rounded-xl border border-line bg-surface-card px-3 py-2 text-sm text-content placeholder:text-content-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-content-muted">Atualizado em {formatDateTime(ticket.updatedAt)}</p>
          <div className="flex flex-wrap gap-1.5">
            {status !== "resolvido" && ticket.status !== "resolvido" ? (
              <Button
                size="sm"
                variant="success"
                onClick={() => void quickResolve()}
                disabled={busy}
                leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden />}
              >
                Resolver
              </Button>
            ) : null}
            <Button
              size="sm"
              onClick={() => void handleSave()}
              disabled={!dirty || busy}
              leftIcon={
                busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />
              }
            >
              Salvar
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function AdminSupportPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AdminTicketsResponse | null>(null);
  const [status, setStatus] = useState<TicketStatus | "all">("aberto");
  const [category, setCategory] = useState<TicketCategory | "all">("all");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(
        await getTickets({
          status: status === "all" ? undefined : status,
          category: category === "all" ? undefined : category,
          search: search.trim() || undefined,
        }),
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, category]);

  // Busca com debounce para não consultar a cada tecla.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, search ? 350 : 0);
    return () => window.clearTimeout(timer);
  }, [load, search]);

  const counts = data?.counts;
  const total = useMemo(
    () => (counts ? counts.aberto + counts.em_analise + counts.resolvido : 0),
    [counts],
  );

  const tabs: { value: TicketStatus | "all"; label: string; count?: number; icon: React.ReactNode }[] = [
    { value: "all", label: "Todos", count: total, icon: <Inbox className="h-3.5 w-3.5" aria-hidden /> },
    { value: "aberto", label: "Abertos", count: counts?.aberto, icon: <MessageCircle className="h-3.5 w-3.5" aria-hidden /> },
    { value: "em_analise", label: "Em análise", count: counts?.em_analise, icon: <Timer className="h-3.5 w-3.5" aria-hidden /> },
    { value: "resolvido", label: "Resolvidos", count: counts?.resolvido, icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> },
  ];

  return (
    <div className="space-y-4 animate-fade-up">
      <header>
        <h1 className="text-mission text-content">Suporte e Feedbacks</h1>
        <p className="mt-1 text-guidance text-content-muted">
          Central de atendimento das dúvidas, problemas de vídeo e sugestões dos alunos.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatus(tab.value)}
            className={cn(
              "rounded-2xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              status === tab.value
                ? "border-primary bg-primary-light/60 dark:border-primary dark:bg-primary/15"
                : "border-line bg-surface-card hover:bg-surface-muted/60",
            )}
          >
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-content-muted">
              {tab.icon} {tab.label}
            </span>
            <span className="mt-1 block text-xl font-extrabold text-content">
              {typeof tab.count === "number" ? tab.count : "—"}
            </span>
          </button>
        ))}
      </div>

      <Card compact className="space-y-2">
        <Input
          label="Buscar nos tickets"
          placeholder="Nome, e-mail ou texto…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          leading={<Search className="h-4 w-4 text-content-muted" aria-hidden />}
        />
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={cn(
              "rounded-full px-3 py-1.5 text-[12px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              category === "all" ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-surface-muted text-content-muted hover:text-content",
            )}
          >
            Todas as categorias
          </button>
          {(Object.keys(TICKET_CATEGORY_LABELS) as TicketCategory[]).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setCategory(value)}
              className={cn(
                "rounded-full px-3 py-1.5 text-[12px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                category === value ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-surface-muted text-content-muted hover:text-content",
              )}
            >
              {CATEGORY_ICON[value]} {TICKET_CATEGORY_LABELS[value]}
            </button>
          ))}
        </div>
      </Card>

      {loading && !data ? (
        <SkeletonTable rows={5} columns={3} />
      ) : !data || data.tickets.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 py-10 text-center">
          <Inbox className="h-8 w-8 text-content-muted" aria-hidden />
          <p className="font-semibold text-content">Nenhum ticket nesta visão</p>
          <p className="text-guidance text-content-muted">
            Todos os atendimentos desta categoria estão em dia. 🎉
          </p>
        </Card>
      ) : (
        <ul className="space-y-2">
          {data.tickets.map((ticket) => (
            <li key={ticket.id}>
              <TicketCard ticket={ticket} />
            </li>
          ))}
        </ul>
      )}

      <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-content-muted">
        <UserRound className="h-3 w-3" aria-hidden />
        Tickets novos chegam do formulário "Falar com o Suporte" do App do Aluno.
      </p>
    </div>
  );
}
