import { AlertTriangle } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Skeletons                                                           */
/* ------------------------------------------------------------------ */

export function SkeletonMetrics({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-hidden>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="rounded-2xl border border-line bg-surface-card p-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-7 w-20" />
          <Skeleton className="mt-3 h-3 w-32" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 6, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface-card" aria-hidden>
      <div className="border-b border-line bg-surface-muted/60 px-4 py-3">
        <Skeleton className="h-3 w-40" />
      </div>
      <div className="divide-y divide-line">
        {Array.from({ length: rows }).map((_, row) => (
          <div
            key={row}
            className="grid items-center gap-3 px-4 py-3"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((__, col) => (
              <Skeleton key={col} className={cn("h-4", col === 0 ? "w-3/4" : "w-1/2")} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Métrica                                                             */
/* ------------------------------------------------------------------ */

export interface MetricCardProps {
  label: string;
  value: string;
  hint?: string;
  /** Variação (ex.: "+12% vs semana anterior"). */
  trend?: string;
  trendTone?: "up" | "down" | "neutral";
  icon?: React.ReactNode;
}

export function MetricCard({ label, value, hint, trend, trendTone = "neutral", icon }: MetricCardProps) {
  return (
    <div className="rounded-2xl border border-line bg-surface-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-label uppercase text-content-muted">{label}</p>
        {icon ? (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary [&>svg]:h-4 [&>svg]:w-4">
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-2xl font-extrabold text-content">{value}</p>
      {hint ? <p className="mt-1 text-[12px] text-content-muted">{hint}</p> : null}
      {trend ? (
        <p
          className={cn(
            "mt-2 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold",
            trendTone === "up" && "bg-success-subtle text-emerald-700 dark:text-emerald-300",
            trendTone === "down" && "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
            trendTone === "neutral" && "bg-surface-muted text-content-muted",
          )}
        >
          {trend}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* AlertDialog                                                         */
/* ------------------------------------------------------------------ */

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  busy?: boolean;
}

/** Diálogo de confirmação obrigatório para ações destrutivas. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  tone = "danger",
  busy = false,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} title={title} description={description}>
      <div className="space-y-4">
        <div
          className={cn(
            "flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-guidance",
            tone === "danger"
              ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"
              : "bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary",
          )}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>{description}</p>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={busy} fullWidth>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "danger" ? "default" : "success"}
            onClick={onConfirm}
            disabled={busy}
            fullWidth
            className={tone === "danger" ? "bg-red-600 hover:bg-red-700 active:bg-red-700" : undefined}
          >
            {busy ? "Processando…" : confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Formatação                                                          */
/* ------------------------------------------------------------------ */

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "2-digit",
});

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value.includes("T") ? value : value.replace(" ", "T") + "Z");
  if (Number.isNaN(date.getTime())) return "—";
  return dateFormatter.format(date);
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value.includes("T") ? value : value.replace(" ", "T") + "Z");
  if (Number.isNaN(date.getTime())) return "—";
  return dateTimeFormatter.format(date);
}

export function relativeTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value.includes("T") ? value : value.replace(" ", "T") + "Z");
  if (Number.isNaN(date.getTime())) return "—";
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `há ${days} d`;
  return formatDate(value);
}

export const PLAN_LABELS: Record<string, string> = {
  free: "Gratuito",
  paid: "Desafio Pago",
  pro: "Assinatura Pro",
};

export const TICKET_CATEGORY_LABELS: Record<string, string> = {
  duvida_libras: "Dúvida de LIBRAS",
  problema_video: "Problema de vídeo",
  sugestao: "Sugestão",
  outro: "Outro",
};
