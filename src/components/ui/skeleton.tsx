import { cn } from "@/lib/utils";

/**
 * Esqueleto de carregamento (loading state).
 *
 * Blocos com gradiente animado, no mesmo tom da superfície — evita "piscar"
 * enquanto o conteúdo chega do SQLite.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-pulse rounded-lg bg-surface-muted",
        className,
      )}
    />
  );
}
