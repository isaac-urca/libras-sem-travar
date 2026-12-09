import { useId } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  /** Elemento alinhado à direita dentro do campo (ex.: botão de mostrar senha). */
  trailing?: React.ReactNode;
  /** Elemento alinhado à esquerda (ex.: ícone). */
  leading?: React.ReactNode;
  containerClassName?: string;
}

/**
 * Campo de texto acessível com label, dica e mensagem de erro.
 * Reaproveita os tokens de cor/tipografia do design system.
 */
export function Input({
  label,
  error,
  hint,
  trailing,
  leading,
  className,
  containerClassName,
  id,
  ...props
}: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className={cn("w-full", containerClassName)}>
      {label ? (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-semibold text-content"
        >
          {label}
        </label>
      ) : null}

      <div className="relative">
        {leading ? (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-content-muted [&>svg]:h-5 [&>svg]:w-5">
            {leading}
          </span>
        ) : null}

        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "h-12 w-full rounded-xl border bg-surface-card px-3.5 text-guidance text-content",
            "placeholder:text-content-muted/70 transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
            "disabled:cursor-not-allowed disabled:opacity-60",
            leading && "pl-11",
            trailing && "pr-12",
            error ? "border-red-400 dark:border-red-500/70" : "border-line",
            className,
          )}
          {...props}
        />

        {trailing ? (
          <span className="absolute inset-y-0 right-0 flex items-center pr-1.5">{trailing}</span>
        ) : null}
      </div>

      {error ? (
        <p id={`${inputId}-error`} role="alert" className="mt-1.5 text-[12px] font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="mt-1.5 text-[12px] text-content-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
