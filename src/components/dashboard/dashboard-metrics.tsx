import { Flame, Hand, Target } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { cn } from "@/lib/utils";

export interface DashboardMetricsProps {
  completedCount: number;
  totalMissions: number;
  practiceDays: number;
  masteredSigns: number;
}

/** Grid com os 3 cards de resumo do painel. */
export function DashboardMetrics({
  completedCount,
  totalMissions,
  practiceDays,
  masteredSigns,
}: DashboardMetricsProps) {
  const percent = totalMissions === 0 ? 0 : (completedCount / totalMissions) * 100;
  const isComplete = totalMissions > 0 && completedCount >= totalMissions;

  return (
    <section aria-labelledby="metrics-title" className="space-y-2">
      <h2 id="metrics-title" className="sr-only">
        Resumo da sua evolução
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {/* Missões concluídas (ocupa 2 colunas no mobile estreito) */}
        <Card compact className="col-span-2 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary">
                <Target className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="text-label uppercase text-content-muted">Missões Concluídas</p>
                <p className="text-signal text-content">
                  <span className="text-xl font-extrabold">
                    {completedCount}/{totalMissions}
                  </span>
                </p>
              </div>
            </div>
            <span
              className={cn(
                "text-sm font-bold",
                isComplete ? "text-success" : "text-primary-dark dark:text-primary",
              )}
              aria-hidden
            >
              {Math.round(percent)}%
            </span>
          </div>
          <ProgressBar
            value={percent}
            label="Missões concluídas"
            size="sm"
            aria-valuetext={`${completedCount} de ${totalMissions} missões`}
          />
        </Card>

        {/* Dias de prática */}
        <Card compact className="flex flex-col gap-1.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-subtle text-accent-hover dark:bg-accent/20 dark:text-accent">
            <Flame className="h-5 w-5" aria-hidden />
          </span>
          <p className="text-label uppercase text-content-muted">Dias de Prática</p>
          <p className="text-xl font-extrabold leading-none text-content">
            {practiceDays}
            <span className="ml-1 text-[12px] font-semibold text-content-muted">
              {practiceDays === 1 ? "dia ativo" : "dias ativos"}
            </span>
          </p>
        </Card>

        {/* Sinais dominados */}
        <Card compact className="flex flex-col gap-1.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-success-subtle text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
            <Hand className="h-5 w-5" aria-hidden />
          </span>
          <p className="text-label uppercase text-content-muted">Sinais Dominados</p>
          <p className="text-xl font-extrabold leading-none text-content">
            {masteredSigns}
            <span className="ml-1 text-[12px] font-semibold text-content-muted">sinais</span>
          </p>
        </Card>
      </div>
    </section>
  );
}
