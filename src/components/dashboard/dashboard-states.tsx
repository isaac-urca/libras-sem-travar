import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Bloco pulsante base do skeleton (respeita prefers-reduced-motion via CSS). */
function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-xl bg-surface-muted", className)}
      aria-hidden
    />
  );
}

/** Placeholders no formato do painel real enquanto o SQLite responde. */
export function DashboardSkeleton() {
  return (
    <div
      className="space-y-5"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Carregando seu painel"
    >
      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-6 w-40 rounded-full" />
        </div>
        <Skeleton className="h-11 w-11 rounded-full" />
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="col-span-2 h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>

      {/* Hero */}
      <Skeleton className="h-44 rounded-2xl" />

      {/* Trilha */}
      <div className="space-y-2">
        <Skeleton className="h-5 w-36" />
        {Array.from({ length: 7 }).map((_, index) => (
          <Skeleton key={index} className="h-28 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export interface DashboardErrorProps {
  message: string;
  onRetry: () => void;
}

/** Estado de erro amigável com ação de retry — não quebra a aplicação. */
export function DashboardError({ message, onRetry }: DashboardErrorProps) {
  return (
    <Card className="border-red-300 bg-red-50/60 text-center dark:border-red-500/40 dark:bg-red-500/10">
      <div className="flex flex-col items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-300">
          <AlertTriangle className="h-6 w-6" aria-hidden />
        </span>
        <div className="space-y-1">
          <h2 className="text-signal text-content">Não conseguimos carregar seu painel</h2>
          <p role="alert" className="text-guidance text-content-muted">
            {message}
          </p>
        </div>
        <Button
          variant="default"
          onClick={onRetry}
          leftIcon={<RefreshCw />}
          aria-label="Tentar carregar o painel novamente"
        >
          Tentar novamente
        </Button>
      </div>
    </Card>
  );
}
