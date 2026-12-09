import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Clock,
  DollarSign,
  Filter,
  MessageSquare,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/contexts/toast-context";
import { getErrorMessage } from "@/lib/auth-api";
import { getAiLogs } from "@/services/admin-service";
import type { AdminAiLogsResponse, AdminAiMessage } from "@/types/admin";
import { MetricCard, SkeletonMetrics, SkeletonTable, formatDateTime, relativeTime } from "@/components/admin/admin-ui";
import { cn } from "@/lib/utils";

type FeedbackFilter = "all" | "down" | "up" | "none";
type StatusFilter = "all" | "ok" | "error";

function StatusBadge({ status }: { status: AdminAiMessage["status"] }) {
  if (status === "ok") {
    return (
      <Badge variant="success" className="gap-1">
        <CheckCircle2 className="h-3 w-3" aria-hidden /> OK
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="gap-1 text-red-600 dark:text-red-400">
      <AlertCircle className="h-3 w-3" aria-hidden /> Erro
    </Badge>
  );
}

export function AdminAiLogsPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AdminAiLogsResponse | null>(null);
  const [feedback, setFeedback] = useState<FeedbackFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const filters: { feedback?: "up" | "down"; status?: "ok" | "error" } = {};
      if (feedback === "up" || feedback === "down") filters.feedback = feedback;
      if (status !== "all") filters.status = status;
      setData(await getAiLogs(filters));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedback, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const messages = useMemo(() => {
    if (!data) return [];
    const term = search.trim().toLowerCase();
    return data.messages.filter((message) => {
      if (feedback === "none" && message.feedback !== null) return false;
      if (term) {
        const haystack = `${message.userName} ${message.userEmail} ${message.question} ${message.answer}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [data, search, feedback]);

  const stats = data?.stats;

  return (
    <div className="space-y-4 animate-fade-up">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-mission text-content">Logs do Tutor IA</h1>
          <p className="mt-1 text-guidance text-content-muted">
            Monitoramento de qualidade e custo das respostas de linguagem de sinais.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => void load()}
          disabled={loading}
          leftIcon={<RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} aria-hidden />}
        >
          Atualizar
        </Button>
      </header>

      {loading && !data ? (
        <SkeletonMetrics count={4} />
      ) : stats ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Mensagens (24h)"
            value={String(stats.last24h)}
            hint={`${stats.last7d} nos últimos 7 dias · ${stats.total} no total`}
            icon={<MessageSquare />}
          />
          <MetricCard
            label="Latência média"
            value={`${(stats.avgLatencyMs / 1000).toFixed(1)}s`}
            hint={`Taxa de erro: ${stats.errorRate.toFixed(1)}%`}
            trendTone={stats.errorRate > 10 ? "down" : "up"}
            trend={stats.errorRate > 10 ? "Atenção: erros elevados" : "Dentro do esperado"}
            icon={<Clock />}
          />
          <MetricCard
            label="Tokens consumidos"
            value={stats.tokens.toLocaleString("pt-BR")}
            hint={`Custo estimado $${stats.estimatedCost.toFixed(2)}`}
            icon={<DollarSign />}
          />
          <MetricCard
            label="Avaliação dos alunos"
            value={`${stats.positiveFeedback}👍 / ${stats.negativeFeedback}👎`}
            hint="Feedback explícito nos cards do Tutor"
            trendTone={stats.negativeFeedback > stats.positiveFeedback ? "down" : "up"}
            trend={
              stats.negativeFeedback > stats.positiveFeedback
                ? "Revisar respostas negativas"
                : "Boa aceitação"
            }
            icon={<Zap />}
          />
        </div>
      ) : null}

      <Card compact className="space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-content-muted">
          <Filter className="h-3.5 w-3.5" aria-hidden /> Filtros
        </div>
        <Input
          label="Buscar por aluno ou conteúdo"
          placeholder="Nome, e-mail, pergunta ou resposta…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "Todos os feedbacks"],
              ["down", "👎 Negativos"],
              ["up", "👍 Positivos"],
              ["none", "Sem feedback"],
            ] as [FeedbackFilter, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFeedback(value)}
              className={cn(
                "rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                feedback === value
                  ? "bg-primary text-white"
                  : "bg-surface-muted text-content-muted hover:text-content",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "Todos os status"],
              ["error", "Somente erros"],
              ["ok", "Somente sucesso"],
            ] as [StatusFilter, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatus(value)}
              className={cn(
                "rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                status === value
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                  : "bg-surface-muted text-content-muted hover:text-content",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </Card>

      {loading && !data ? (
        <SkeletonTable rows={6} columns={4} />
      ) : messages.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 py-10 text-center">
          <Bot className="h-8 w-8 text-content-muted" aria-hidden />
          <p className="font-semibold text-content">Nenhuma conversa encontrada</p>
          <p className="text-guidance text-content-muted">Ajuste os filtros ou limpe a busca.</p>
        </Card>
      ) : (
        <ul className="space-y-2">
          {messages.map((message) => {
            const isOpen = expanded === message.id;
            return (
              <li key={message.id}>
                <Card noPadding className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : message.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-start gap-3 p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary">
                      <Bot className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-content">{message.userName}</span>
                        <span className="text-[11px] text-content-muted">
                          {message.missionDay ? `Dia ${String(message.missionDay).padStart(2, "0")}` : "Sem missão"}
                        </span>
                        <StatusBadge status={message.status} />
                        {message.feedback === "down" ? (
                          <Badge variant="outline" className="gap-1 text-amber-700 dark:text-amber-300">
                            <ThumbsDown className="h-3 w-3" aria-hidden /> Negativo
                          </Badge>
                        ) : null}
                        {message.feedback === "up" ? (
                          <Badge variant="outline" className="gap-1 text-emerald-700 dark:text-emerald-300">
                            <ThumbsUp className="h-3 w-3" aria-hidden /> Positivo
                          </Badge>
                        ) : null}
                      </div>
                      <p className={cn("mt-1 text-[13px] text-content", !isOpen && "line-clamp-2")}>
                        {message.question}
                      </p>
                      <p className="mt-0.5 text-[11px] text-content-muted">
                        {relativeTime(message.createdAt)} · {(message.latencyMs / 1000).toFixed(1)}s ·{" "}
                        {message.tokensUsed.toLocaleString("pt-BR")} tokens
                      </p>
                    </div>
                  </button>

                  {isOpen ? (
                    <div className="space-y-2 border-t border-line bg-surface-muted/30 p-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-content-muted">
                          Pergunta
                        </p>
                        <p className="whitespace-pre-wrap text-sm text-content">{message.question}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-content-muted">
                          Resposta do Tutor IA
                        </p>
                        <p className="whitespace-pre-wrap rounded-xl border border-line bg-surface-card p-2.5 text-sm text-content">
                          {message.answer || "—"}
                        </p>
                      </div>
                      <p className="text-[11px] text-content-muted">
                        {message.userEmail} · {formatDateTime(message.createdAt)} ·{" "}
                        {message.missionTitle || "Sem missão vinculada"}
                      </p>
                    </div>
                  ) : null}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
