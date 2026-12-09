import { Award, CalendarCheck, Check, Clock, Flame, Hand, Lock, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { JOURNEY_PROGRESS, MISSIONS } from "@/data/missions";
import { cn } from "@/lib/utils";

const metrics = [
  {
    label: "Dias Concluídos",
    value: `${JOURNEY_PROGRESS.completedDays}/${JOURNEY_PROGRESS.totalDays}`,
    icon: CalendarCheck,
    tone: "text-primary-dark dark:text-primary bg-primary-light dark:bg-primary/20",
  },
  {
    label: "Sinais Praticados",
    value: String(JOURNEY_PROGRESS.practicedSigns),
    icon: Hand,
    tone: "text-accent-hover bg-accent-subtle dark:bg-accent/20 dark:text-accent",
  },
  {
    label: "Minutos de Prática",
    value: `${JOURNEY_PROGRESS.practiceMinutes} min`,
    icon: Clock,
    tone: "text-emerald-600 bg-success-subtle dark:bg-emerald-500/20 dark:text-emerald-300",
  },
];

export function ProgressPage() {
  const pct = (JOURNEY_PROGRESS.completedDays / JOURNEY_PROGRESS.totalDays) * 100;

  return (
    <div className="space-y-5 animate-fade-up">
      <header>
        <h1 className="text-mission text-content">Meu Progresso</h1>
        <p className="mt-1 text-guidance text-content-muted">
          Acompanhe sua evolução ao longo do desafio.
        </p>
      </header>

      {/* Métricas */}
      <section aria-label="Métricas da jornada" className="grid grid-cols-1 gap-3">
        {metrics.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} compact className="flex items-center gap-3">
            <span className={cn("flex h-11 w-11 items-center justify-center rounded-xl", tone)}>
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="text-label uppercase text-content-muted">{label}</p>
              <p className="text-xl font-bold text-content">{value}</p>
            </div>
          </Card>
        ))}
      </section>

      {/* Progresso geral */}
      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-signal text-content">Progresso do desafio</h2>
          <Badge variant="accent">
            <Flame className="h-3.5 w-3.5" aria-hidden />
            {JOURNEY_PROGRESS.currentStreak}d
          </Badge>
        </div>
        <div className="mt-3">
          <ProgressBar
            value={pct}
            label="Dias concluídos no desafio"
            showValue
            size="md"
          />
        </div>
      </Card>

      {/* Timeline dos 7 marcos */}
      <section aria-labelledby="milestones-title" className="space-y-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary-dark dark:text-primary" aria-hidden />
          <h2 id="milestones-title" className="text-signal text-content">
            Marcos da jornada
          </h2>
        </div>

        <Card noPadding className="p-4">
          <ol className="space-y-3">
            {MISSIONS.map((mission, index) => {
              const done = mission.status === "completed";
              const locked = mission.status === "locked";
              const isLast = index === MISSIONS.length - 1;
              return (
                <li key={mission.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold",
                        done && "bg-success text-white",
                        mission.status === "available" && "bg-primary text-white",
                        mission.status === "in-progress" && "bg-accent text-slate-900",
                        locked && "bg-surface-muted text-content-muted",
                      )}
                      aria-hidden
                    >
                      {done ? <Check className="h-4 w-4" /> : locked ? <Lock className="h-3.5 w-3.5" /> : mission.day}
                    </span>
                    {!isLast ? <span className="mt-1 w-0.5 flex-1 rounded-full bg-line" aria-hidden /> : null}
                  </div>
                  <div className="flex-1 pb-1">
                    <p className="text-sm font-semibold text-content">{mission.title}</p>
                    <p className="text-[12px] text-content-muted">
                      Dia {mission.day} · {mission.durationMin} min
                      {locked ? " · Bloqueado" : done ? " · Concluído" : " · Disponível"}
                    </p>
                  </div>
                  <Award
                    className={cn(
                      "h-5 w-5 shrink-0",
                      done ? "text-success" : "text-pending",
                    )}
                    aria-hidden
                  />
                </li>
              );
            })}
          </ol>
        </Card>
      </section>
    </div>
  );
}
