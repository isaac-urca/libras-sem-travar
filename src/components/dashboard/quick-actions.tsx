import { ArrowRight, BookMarked, Lightbulb, Video } from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import type { SavedSignItem } from "@/types/libras";

export interface QuickActionsProps {
  savedSigns: SavedSignItem[];
  masteredSigns: number;
}

/** Atalhos: glossário dos sinais aprendidos + dica de prática. */
export function QuickActions({ savedSigns, masteredSigns }: QuickActionsProps) {
  const highlights = savedSigns.slice(0, 3);

  return (
    <section aria-labelledby="quick-actions-title" className="space-y-2.5">
      <h2 id="quick-actions-title" className="text-signal text-content">
        Ações Rápidas
      </h2>

      <Link
        to="/missoes"
        className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      >
        <Card compact className="transition-colors hover:border-primary/50">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary">
                <BookMarked className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="truncate text-guidance font-semibold text-content">
                  Glossário de Sinais Aprendidos
                </p>
                <p className="text-[12px] text-content-muted">
                  {masteredSigns > 0
                    ? `${masteredSigns} sinais desbloqueados para revisar`
                    : "Seus sinais aparecem aqui conforme você avança"}
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-primary-dark dark:text-primary" aria-hidden />
          </div>

          {highlights.length > 0 ? (
            <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Sinais recentes">
              {highlights.map(({ id, sign }) => (
                <li
                  key={id}
                  className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-semibold text-content"
                >
                  <Video className="h-3 w-3 text-content-muted" aria-hidden />
                  {sign.name}
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
      </Link>

      <Card compact className="border-dashed">
        <div className="flex items-start gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-subtle text-accent-hover dark:bg-accent/20 dark:text-accent">
            <Lightbulb className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="text-guidance font-semibold text-content">Como Praticar Melhor</p>
            <p className="mt-0.5 text-[13px] leading-snug text-content-muted">
              Dica: pratique em frente a um espelho ou com a câmera frontal. Repetir devagar
              fixa o movimento melhor que repetir rápido.
            </p>
          </div>
        </div>
      </Card>
    </section>
  );
}
