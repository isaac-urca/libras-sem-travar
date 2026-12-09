import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Tamanho da área de toque (44px por padrão). */
  size?: "sm" | "md";
  /** Variante vazada (borda) ou fantasma (só hover). */
  variant?: "outline" | "ghost" | "solid";
  label: string;
}

const variants = {
  outline: "border border-line bg-surface-card text-content hover:bg-surface-muted",
  ghost: "text-content-muted hover:bg-surface-muted hover:text-content",
  solid: "bg-primary text-white hover:bg-primary-dark",
} as const;

/** Botão quadrado de ícone, com área de toque acessível e rótulo. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    { label, size = "md", variant = "outline", className, children, type = "button", ...props },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        title={label}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-xl transition-colors active:scale-95 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface [&>svg]:h-5 [&>svg]:w-5",
          variants[variant],
          size === "sm" ? "h-9 w-9" : "h-touch w-touch",
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  },
);
