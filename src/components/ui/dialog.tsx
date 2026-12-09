import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { IconButton } from "@/components/ui/icon-button";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  /** Posição: centralizado (modal) ou ancorado embaixo (drawer mobile). */
  placement?: "center" | "bottom";
  className?: string;
}

/**
 * Modal/Drawer acessível e mobile-first.
 *
 * - Escape fecha; clique fora fecha.
 * - Foco vai para o painel ao abrir e volta ao gatilho ao fechar.
 * - Rola por dentro quando o conteúdo é maior que a tela.
 * - Bloqueia o scroll do body enquanto aberto.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  placement = "center",
  className,
}: DialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocus.current = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const timer = window.setTimeout(() => panelRef.current?.focus(), 0);

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", handleKey);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = overflow;
      previousFocus.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-center" role="presentation">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          "relative z-10 flex w-full max-w-md flex-col overflow-hidden border-line bg-surface-card shadow-xl outline-none",
          placement === "bottom"
            ? "mt-auto max-h-[88vh] rounded-t-2xl border-t animate-slide-up"
            : "m-auto max-h-[90vh] rounded-2xl border animate-fade-up",
          className,
        )}
      >
        <div className="flex items-start gap-3 border-b border-line px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-signal text-content">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-0.5 text-guidance text-content-muted">
                {description}
              </p>
            ) : null}
          </div>
          <IconButton label="Fechar" variant="ghost" size="sm" onClick={onClose}>
            <X aria-hidden />
          </IconButton>
        </div>
        <div className="overflow-y-auto overscroll-contain px-4 py-4">{children}</div>
      </div>
    </div>
  );
}
