import { cn } from "@/lib/utils";

export interface ProgressBarProps {
  /** Valor de 0 a 100. */
  value: number;
  /** Rótulo acessível (ex.: "Progresso da jornada"). */
  label?: string;
  className?: string;
  /** Altura da barra. */
  size?: "sm" | "md";
  showValue?: boolean;
}

export function ProgressBar({
  value,
  label = "Progresso",
  className,
  size = "md",
  showValue = false,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));

  return (
    <div className={cn("w-full", className)}>
      {showValue ? (
        <div className="mb-1.5 flex items-center justify-between text-label normal-case tracking-normal text-content-muted">
          <span>{label}</span>
          <span className="font-semibold text-content">{clamped}%</span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className={cn(
          "w-full overflow-hidden rounded-full bg-surface-muted",
          size === "sm" ? "h-1.5" : "h-2.5",
        )}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary via-primary to-accent animate-progress-fill transition-[width] duration-500 ease-out"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
