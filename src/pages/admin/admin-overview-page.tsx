import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Bot,
  CheckCircle2,
  MessageSquare,
  RefreshCw,
  TrendingUp,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/contexts/toast-context";
import { getErrorMessage } from "@/lib/auth-api";
import { getAdminOverview } from "@/services/admin-service";
import type { AdminActivity, AdminOverview } from "@/types/admin";
import {
  MetricCard,
  SkeletonMetrics,
  relativeTime,
} from "@/components/admin/admin-ui";
import { cn } from "@/lib/utils";

const ACTIVITY_ICON: Record<string, { icon: typeof Bot; tone: string }> = {
  mission_completed: { icon: CheckCircle2, tone: "text-emerald-600 dark:text-emerald-400" },
  ticket_created: { icon: MessageSquare, tone: "text-accent-hover" },
  ticket_updated: { icon: MessageSquare, tone: "text-primary-dark dark:text-primary" },
  plan_changed: { icon: TrendingUp, tone: "text-primary-dark dark:text-primary" },
  role_changed: { icon: Users, tone: "text-primary-dark dark:text-primary" },
  user_blocked: { icon: Users, tone: "text-red-600 dark:text-red-400" },
  user_unblocked: { icon: Users, tone: "text-emerald-600 dark:text-emerald-400" },
};

export function AdminOverviewPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [activity, setActivity] = useState<AdminActivity[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError(null);
    try {
      const data = await getAdminOverview();
      setOverview(data.overview);
      setActivity(data.activity);
    } catch (err) {
      setError(getErrorMessage(err));
      if (silent) toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const maxFunnel = Math.max(1, ...(overview?.funnel.map((item) => item.completed) ?? [1]));

  return (
    <div className="space-y-5 animate-fade-up">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-mission text-content">Visão Geral</h1>
          <p className="mt-1 text-guidance text-content-muted">
            Funil de aprendizagem dos 7 dias e saúde da operação.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void load(true)}
          disabled={refreshing}
          leftIcon={<RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} aria-hidden />}
        >
          Atualizar
        </Button>
      </header>

      {loading ? (
        <SkeletonMetrics />
      ) : error ? (
        <EmptyState
          icon={<Activity />}
          title="Não foi possível carregar as métricas"
          description={error}
          action={<Button onClick={() => void load()}>Tentar novamente</Button>}
        />
      ) : overview ? (
        <>
          <section aria-label="Métricas chave" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Total de Alunos"
              value={String(overview.totalStudents)}
              hint={`${overview.newLast7Days} novos nos últimos 7 dias`}
              trend={`${overview.growthPercent >= 0 ? "+" : ""}${overview.growthPercent}% vs semana anterior`}
              trendTone={overview.growthPercent >= 0 ? "up" : "down"}
              icon={<Users aria-hidden />}
            />
            <MetricCard
              label="Ativos no Desafio"
              value={String(overview.activeStudents)}
              hint="Com atividade nos últimos 7 dias"
              trend={
                overview.totalStudents > 0
                  ? `${Math.round((overview.activeStudents / overview.totalStudents) * 100)}% da base`
                  : "Sem alunos"
              }
              icon={<Activity aria-hidden />}
            />
            <MetricCard
              label="Conclusão do Desafio"
              value={`${overview.completionRate}%`}
              hint={`${overview.completedAll} concluíram a Missão 07`}
              icon={<CheckCircle2 aria-hidden />}
            />
            <MetricCard
              label="Mensagens do Tutor IA"
              value={overview.aiMessages.toLocaleString("pt-BR")}
              hint={`${overview.aiTokens.toLocaleString("pt-BR")} tokens processados`}
              trend={`Custo estimado US$ ${overview.aiEstimatedCost.toFixed(2)}`}
              icon={<Bot aria-hidden />}
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-5">
            {/* Funil */}
            <Card className="lg:col-span-3">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-signal text-content">Funil de Retenção Pedagógica</h2>
                  <p className="text-guidance text-content-muted">
                    Alunos que concluíram cada dia do desafio.
                  </p>
                </div>
              </div>
              <ul className="space-y-3">
                {overview.funnel.map((item) => {
                  const width = Math.round((item.completed / maxFunnel) * 100);
                  const dropFromPrev =
                    item.day > 1
                      ? overview.funnel[item.day - 2].completed - item.completed
                      : 0;
                  const highestDrop =
                    item.day > 1 &&
                    dropFromPrev > 0 &&
                    item.day - 1 ===
                      overview.funnel.reduce(
                        (worst, current, index, all) =>
                          index > 0 && all[index - 1].completed - current.completed > all[worst].completed - all[worst + 1 > all.length - 1 ? worst : worst + 1].completed
                            ? index
                            : worst,
                        1,
                      );
                  return (
                    <li key={item.day} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="font-semibold text-content">{item.label}</span>
                        <span className="text-content-muted">
                          {item.completed} alunos · {item.percent}%
                          {item.day > 1 && dropFromPrev > 0 ? (
                            <span className={cn("ml-2 font-semibold", highestDrop ? "text-red-500" : "text-content-muted")}>
                              −{dropFromPrev}
                            </span>
                          ) : null}
                        </span>
                      </div>
                      <div className="h-3 overflow-hidden rounded-full bg-surface-muted" role="presentation">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            highestDrop ? "bg-red-400" : "bg-primary",
                          )}
                          style={{ width: `${Math.max(width, item.completed > 0 ? 6 : 0)}%` }}
                          aria-hidden
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-[12px] text-content-muted">
                Dica: a queda em vermelho indica o dia com maior desistência — vale revisar o
                conteúdo e a dificuldade da missão.
              </p>
            </Card>

            {/* Atividades recentes */}
            <Card className="lg:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-signal text-content">Atividades Recentes</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2"
                  onClick={() => void load(true)}
                  aria-label="Atualizar atividades"
                >
                  <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} aria-hidden />
                </Button>
              </div>
              {activity.length === 0 ? (
                <p className="py-6 text-center text-guidance text-content-muted">
                  Nenhuma atividade registrada ainda.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {activity.map((item) => {
                    const meta = ACTIVITY_ICON[item.kind] ?? {
                      icon: Activity,
                      tone: "text-content-muted",
                    };
                    const Icon = meta.icon;
                    return (
                      <li key={item.id} className="flex items-start gap-2.5 py-2.5">
                        <span className={cn("mt-0.5 shrink-0", meta.tone)}>
                          <Icon className="h-4 w-4" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-guidance leading-snug text-content">{item.message}</p>
                          <p className="text-[11px] text-content-muted">{relativeTime(item.createdAt)}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>

          {overview.openTickets > 0 ? (
            <Card className="flex flex-wrap items-center justify-between gap-3 border-accent/40 bg-accent-subtle/40">
              <div>
                <p className="text-sm font-semibold text-content">
                  {overview.openTickets} chamado(s) aguardando atendimento
                </p>
                <p className="text-[12px] text-content-muted">
                  {overview.analyzingTickets} em análise · {overview.totalTickets} no total
                </p>
              </div>
              <Button variant="accent" size="sm" onClick={() => (window.location.href = "/admin/suporte")}>
                Ir para o Suporte
              </Button>
            </Card>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
