import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";

interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const AUTODISMISS_MS = 4500;

const toneStyles: Record<ToastTone, { icon: typeof Info; classes: string; iconClass: string }> = {
  success: {
    icon: CheckCircle2,
    classes: "border-success/30 bg-surface-card text-content",
    iconClass: "text-success",
  },
  error: {
    icon: AlertCircle,
    classes: "border-red-400/40 bg-surface-card text-content",
    iconClass: "text-red-500",
  },
  info: {
    icon: Info,
    classes: "border-primary/30 bg-surface-card text-content",
    iconClass: "text-primary",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, tone: ToastTone = "info") => {
      const id = ++counter.current;
      setToasts((current) => [...current, { id, tone, message }]);
      window.setTimeout(() => dismiss(id), AUTODISMISS_MS);
    },
    [dismiss],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      toast,
      success: (message) => toast(message, "success"),
      error: (message) => toast(message, "error"),
      info: (message) => toast(message, "info"),
    }),
    [toast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-3 pt-safe"
        role="region"
        aria-label="Notificações"
      >
        <ul className="mt-3 flex w-full max-w-md flex-col gap-2">
          {toasts.map(({ id, tone, message }) => {
            const { icon: Icon, classes, iconClass } = toneStyles[tone];
            return (
              <li
                key={id}
                role="status"
                aria-live="polite"
                className={cn(
                  "pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-3 shadow-lg animate-fade-up",
                  classes,
                )}
              >
                <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", iconClass)} aria-hidden />
                <p className="flex-1 text-sm font-medium leading-snug">{message}</p>
                <button
                  type="button"
                  onClick={() => dismiss(id)}
                  className="rounded-md p-0.5 text-content-muted transition-colors hover:text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  aria-label="Fechar notificação"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast deve ser usado dentro de <ToastProvider>");
  return ctx;
}
