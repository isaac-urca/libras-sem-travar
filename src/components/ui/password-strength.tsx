import { cn } from "@/lib/utils";
import { getPasswordStrength, MIN_PASSWORD_LENGTH } from "@/lib/validation";

export interface PasswordStrengthProps {
  password: string;
  className?: string;
}

const tones = {
  danger: { bar: "bg-red-500", text: "text-red-600 dark:text-red-400" },
  warning: { bar: "bg-accent", text: "text-accent-hover dark:text-accent" },
  success: { bar: "bg-success", text: "text-emerald-600 dark:text-emerald-400" },
} as const;

/** Indicador visual de força da senha + requisito mínimo. */
export function PasswordStrength({ password, className }: PasswordStrengthProps) {
  const strength = getPasswordStrength(password);
  const meetsMinimum = password.length >= MIN_PASSWORD_LENGTH;
  const tone = tones[strength.tone];
  const filled = password ? strength.score : 0;

  return (
    <div className={cn("space-y-1.5", className)} aria-live="polite">
      <div className="flex gap-1" aria-hidden>
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              index < filled ? tone.bar : "bg-surface-muted",
            )}
          />
        ))}
      </div>
      <p className="flex items-center justify-between text-[12px]">
        <span className="text-content-muted">
          Mínimo de {MIN_PASSWORD_LENGTH} caracteres
          {meetsMinimum ? " ✓" : ""}
        </span>
        <span className={cn("font-semibold", tone.text)}>
          {password ? strength.label : ""}
        </span>
      </p>
    </div>
  );
}
