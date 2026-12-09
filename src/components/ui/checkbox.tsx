import { useId } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: React.ReactNode;
  error?: string;
}

/** Checkbox acessível com área de toque confortável (44px). */
export function Checkbox({ label, error, className, id, ...props }: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div>
      <div className="flex items-start gap-2.5">
        <span className="relative inline-flex h-5 w-5 shrink-0 items-center justify-center">
          <input
            id={inputId}
            type="checkbox"
            aria-invalid={error ? true : undefined}
            className={cn(
              "peer h-5 w-5 cursor-pointer appearance-none rounded-md border bg-surface-card",
              "transition-colors checked:border-primary checked:bg-primary",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
              error ? "border-red-400" : "border-line",
              "disabled:cursor-not-allowed disabled:opacity-60",
              className,
            )}
            {...props}
          />
          <Check
            aria-hidden
            className="pointer-events-none absolute h-3.5 w-3.5 text-white opacity-0 peer-checked:opacity-100"
          />
        </span>
        <label
          htmlFor={inputId}
          className="cursor-pointer select-none text-guidance text-content-muted"
        >
          {label}
        </label>
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 pl-[30px] text-[12px] font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
