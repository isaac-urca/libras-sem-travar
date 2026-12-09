import { Hand } from "lucide-react";
import { cn } from "@/lib/utils";

/** Splash exibido enquanto a sessão persistida é restaurada. */
export function LoadingScreen({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex min-h-screen justify-center bg-surface",
        className,
      )}
    >
      <div className="flex min-h-screen w-full max-w-md flex-col items-center justify-center gap-4 border-x border-line bg-surface px-6">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-white shadow-md">
          <Hand className="h-8 w-8" aria-hidden />
        </span>
        <div className="flex flex-col items-center gap-3">
          <span
            role="status"
            aria-label="Carregando sua sessão"
            className="h-8 w-8 animate-spin rounded-full border-[3px] border-primary border-t-transparent"
          />
          <p className="text-guidance text-content-muted">Carregando sua sessão…</p>
        </div>
      </div>
    </div>
  );
}
