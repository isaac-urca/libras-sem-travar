import { forwardRef } from "react";
import { cn } from "@/lib/utils";

type Variant = "default" | "accent" | "outline" | "ghost" | "success";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  /** Ocupa toda a largura disponível (útil em rodapés de ação no mobile). */
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const base =
  "inline-flex select-none items-center justify-center gap-2 rounded-xl font-semibold " +
  "transition-colors duration-150 active:scale-[0.985] disabled:pointer-events-none " +
  "disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface " +
  "touch-manipulation";

const variants: Record<Variant, string> = {
  default:
    "bg-primary text-white shadow-sm hover:bg-primary-dark active:bg-primary-dark",
  accent:
    "bg-accent text-slate-900 shadow-sm hover:bg-accent-hover active:bg-accent-hover",
  outline:
    "border border-line bg-surface-card text-content hover:bg-surface-muted active:bg-surface-muted",
  ghost:
    "bg-transparent text-content hover:bg-surface-muted active:bg-surface-muted",
  success:
    "bg-success text-white shadow-sm hover:bg-emerald-600 active:bg-emerald-600",
};

// Altura mínima de 44px em todos os tamanhos (área de toque confortável).
const sizes: Record<Size, string> = {
  sm: "h-touch min-h-touch px-3 text-sm",
  md: "h-touch min-h-touch px-4 text-guidance",
  lg: "h-12 min-h-12 px-6 text-base",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant = "default",
    size = "md",
    fullWidth = false,
    leftIcon,
    rightIcon,
    children,
    type = "button",
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        base,
        variants[variant],
        sizes[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    >
      {leftIcon ? <span className="shrink-0 [&>svg]:h-5 [&>svg]:w-5">{leftIcon}</span> : null}
      <span className="truncate">{children}</span>
      {rightIcon ? <span className="shrink-0 [&>svg]:h-5 [&>svg]:w-5">{rightIcon}</span> : null}
    </button>
  );
});
