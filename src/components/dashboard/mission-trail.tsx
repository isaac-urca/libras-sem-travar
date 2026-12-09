import {
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lock,
  Play,
  RotateCcw,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { JourneyItem } from "@/hooks/use-dashboard";
import { cn } from "@/lib/utils";

export interface MissionTrailProps {
  items: JourneyItem[];
}

/** Rótulo do botão conforme o status do dia. */
function actionLabel(item: JourneyItem): string {
  if (item.status === "completed") return "Revisar";
  if (item.status === "current") {
    return item.mission.status === "in_progress" ? "Continuar" : "Iniciar";
  }
  return "";
}

function TrailRow({ item, isLast }: { item: JourneyItem; isLast: boolean }) {
  const { mission, status, dayLabel, href } = item;
  const locked = status === "locked";
  const completed = status === "completed";
  const current = status === "current";

  const content = (
    <div
      className={cn(
        "flex flex-1 items-start gap-3 rounded-xl border p-3 transition-colors",
        completed && "border-success/30 bg-success-subtle/40 dark:bg-emerald-500/10",
        current && "border-primary bg-primary-light/40 shadow-sm dark:bg-primary/10",
        locked && "border-line bg-surface-card opacity-60",
        !locked && !current && "hover:border-primary/50",
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={current ? "primary" : completed ? "success" : "muted"}>
            {dayLabel}
          </Badge>
          {completed ? (
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" aria-hidden />
              Concluída
            </Badge>
          ) : current ? (
            <Badge variant="accent">Em Aberto</Badge>
          ) : (
            <Badge variant="muted">
              <Lock className="h-3 w-3" aria-hidden />
              Bloqueada
            </Badge>
          )}
        </div>

        <h3 className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug text-content">
          {mission.title}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-[12px] text-content-muted">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {mission.estimatedTimeMinutes} min
          </span>
          {mission.subtitle ? <span> • {mission.subtitle}</span> : null}
        </p>

        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-content-muted">
            {locked
              ? `Disponível após o Dia ${String(item.dayNumber - 1).padStart(2, "0")}`
              : completed
                ? "Dia concluído"
                : "Pronta para começar"}
          </span>
          {locked ? (
            <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-content-muted">
              <Lock className="h-3.5 w-3.5" aria-hidden />
              Em breve
            </span>
          ) : (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 text-sm font-bold",
                current ? "text-primary-dark dark:text-primary" : "text-content",
              )}
            >
              {completed ? <RotateCcw className="h-3.5 w-3.5" aria-hidden /> : null}
              {actionLabel(item)}
              <ChevronRight className="h-4 w-4" aria-hidden />
            </span>
          )}
        </div>
      </div>

      <span
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2",
          completed && "border-emerald-500 bg-emerald-500 text-white",
          current && "border-primary bg-primary text-white",
          locked && "border-slate-300 bg-surface-muted text-slate-400 dark:border-slate-600",
        )}
        aria-hidden
      >
        {completed ? (
          <Check className="h-4 w-4" />
        ) : locked ? (
          <Lock className="h-3.5 w-3.5" />
        ) : (
          <Play className="h-3.5 w-3.5" />
        )}
      </span>
    </div>
  );

  return (
    <li className="flex flex-col">
      {locked ? (
        <div aria-disabled="true">{content}</div>
      ) : (
        <Link
          to={href}
          className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          aria-label={`${actionLabel(item)} missão do ${dayLabel}: ${mission.title}`}
        >
          {content}
        </Link>
      )}
      {!isLast ? (
        <span
          aria-hidden
          className={cn(
            "ml-7 h-2.5 w-0.5",
            item.status === "completed" ? "bg-emerald-500/50" : "bg-line",
          )}
        />
      ) : null}
    </li>
  );
}

/** Trilha visual dos 7 dias com status Concluída / Em Aberto / Bloqueada. */
export function MissionTrail({ items }: MissionTrailProps) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="trail-title" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 id="trail-title" className="text-signal text-content">
          Trilha dos 7 Dias
        </h2>
        <Badge variant="outline">
          {items.filter((item) => item.status === "completed").length}/{items.length}
        </Badge>
      </div>
      <Card noPadding className="p-2">
        <ol className="space-y-0">
          {items.map((item, index) => (
            <TrailRow key={item.mission.id} item={item} isLast={index === items.length - 1} />
          ))}
        </ol>
      </Card>
    </section>
  );
}
