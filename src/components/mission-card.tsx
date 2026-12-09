import { Check, ChevronRight, Clock, Lock, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { Mission, MissionStatus } from "@/data/missions";
import { cn } from "@/lib/utils";

const statusMeta: Record<
  MissionStatus,
  { label: string; badge: "default" | "accent" | "success" | "muted"; icon: React.ReactNode }
> = {
  available: {
    label: "Disponível",
    badge: "default",
    icon: <Play className="h-4 w-4" aria-hidden />,
  },
  "in-progress": {
    label: "Em andamento",
    badge: "accent",
    icon: <Clock className="h-4 w-4" aria-hidden />,
  },
  completed: {
    label: "Concluído",
    badge: "success",
    icon: <Check className="h-4 w-4" aria-hidden />,
  },
  locked: {
    label: "Bloqueado",
    badge: "muted",
    icon: <Lock className="h-4 w-4" aria-hidden />,
  },
};

export interface MissionCardProps {
  mission: Mission;
  className?: string;
  /** Exibe o marcador da trilha vertical à esquerda. */
  timeline?: boolean;
  isLast?: boolean;
}

export function MissionCard({ mission, className, timeline, isLast }: MissionCardProps) {
  const locked = mission.status === "locked";
  const meta = statusMeta[mission.status];
  const dayLabel = `Dia ${String(mission.day).padStart(2, "0")}`;
  const actionLabel = mission.status === "completed" ? "Revisar" : "Iniciar";

  const cardBody = (
    <Card
      className={cn(
        "flex-1 transition-colors",
        locked ? "opacity-60" : "hover:border-primary/50",
        mission.status === "available" && "border-primary/40",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={mission.status === "available" ? "primary" : "muted"}>
              {dayLabel}
            </Badge>
            <Badge variant={meta.badge}>{meta.label}</Badge>
          </div>
          <h3 className="mt-2 truncate text-signal text-content">{mission.title}</h3>
          <p className="mt-0.5 line-clamp-2 text-guidance text-content-muted">
            {mission.subtitle}
          </p>
        </div>
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
            mission.status === "completed" && "bg-success-subtle text-emerald-600",
            mission.status === "available" && "bg-primary-light text-primary-dark",
            mission.status === "in-progress" && "bg-accent-subtle text-accent-hover",
            locked && "bg-surface-muted text-pending",
          )}
          aria-hidden
        >
          {meta.icon}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-label normal-case tracking-normal text-content-muted">
          <Clock className="h-4 w-4" aria-hidden />
          {mission.durationMin} min
        </span>

        {locked ? (
          <span className="inline-flex items-center gap-1 text-label normal-case tracking-normal text-content-muted">
            <Lock className="h-3.5 w-3.5" aria-hidden />
            Em breve
          </span>
        ) : (
          <span className="inline-flex items-center gap-0.5 text-sm font-semibold text-primary-dark dark:text-primary">
            {actionLabel}
            <ChevronRight className="h-4 w-4" aria-hidden />
          </span>
        )}
      </div>
    </Card>
  );

  return (
    <div className={cn("relative flex gap-3", className)}>
      {timeline ? (
        <div className="flex flex-col items-center pt-1" aria-hidden>
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold",
              mission.status === "completed" && "border-success bg-success text-white",
              mission.status === "available" && "border-primary bg-primary text-white",
              mission.status === "in-progress" && "border-accent bg-accent text-slate-900",
              locked && "border-line bg-surface-muted text-content-muted",
            )}
          >
            {mission.status === "completed" ? <Check className="h-4 w-4" /> : mission.day}
          </span>
          {!isLast ? (
            <span
              className={cn(
                "mt-1 w-0.5 flex-1 rounded-full",
                mission.status === "completed" ? "bg-success/40" : "bg-line",
              )}
            />
          ) : null}
        </div>
      ) : null}

      {locked ? (
        <div className="flex flex-1" aria-disabled="true">
          {cardBody}
        </div>
      ) : (
        <Link
          to={`/missao/${mission.id}`}
          className="flex flex-1 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          aria-label={`${actionLabel} missão do dia ${mission.day}: ${mission.title}`}
        >
          {cardBody}
        </Link>
      )}
    </div>
  );
}
