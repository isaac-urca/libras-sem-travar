import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { MISSION_STEPS, type MissionStep } from "@/hooks/use-mission";

/**
 * Indicador das 3 etapas progressivas da missão (Aprender → Praticar →
 * Concluir). Etapas concluídas ganham check; a atual fica destacada.
 */
export function MissionSteps({
  step,
  onSelect,
  practiceEnabled,
}: {
  step: MissionStep;
  onSelect: (step: MissionStep) => void;
  practiceEnabled: boolean;
}) {
  const activeIndex = MISSION_STEPS.findIndex((item) => item.id === step);

  return (
    <ol className="flex items-center gap-1.5" aria-label="Etapas da missão">
      {MISSION_STEPS.map((item, index) => {
        const done = index < activeIndex;
        const active = index === activeIndex;
        const disabled = item.id === "practice" && !practiceEnabled && !active;
        return (
          <li key={item.id} className="flex min-w-0 flex-1 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelect(item.id)}
              disabled={disabled}
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex min-w-0 items-center gap-1.5 rounded-lg px-1.5 py-1 text-label uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50",
                active ? "text-primary-dark dark:text-primary" : "text-content-muted",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold",
                  active && "border-primary bg-primary text-white",
                  done && "border-primary bg-primary-light text-primary-dark",
                  !active && !done && "border-line bg-surface-card",
                )}
                aria-hidden
              >
                {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
            {index < MISSION_STEPS.length - 1 ? (
              <span
                className={cn(
                  "h-0.5 min-w-2 flex-1 rounded-full",
                  done ? "bg-primary" : "bg-line",
                )}
                aria-hidden
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
