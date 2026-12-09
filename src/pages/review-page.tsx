import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  Filter,
  Hand,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { LibrasVideoPlayer } from "@/components/mission/libras-video-player";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useReview } from "@/hooks/use-review";
import { cn } from "@/lib/utils";
import type { ReviewSign } from "@/types/libras";

function ReviewSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <Skeleton className="h-11 w-full rounded-xl" />
      <div className="flex gap-2">
        <Skeleton className="h-9 w-20 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="space-y-2">
            <Skeleton className="aspect-square w-full rounded-2xl" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
      <span className="sr-only">Carregando sinais…</span>
    </div>
  );
}

function SignTile({ sign, onOpen }: { sign: ReviewSign; onOpen: (sign: ReviewSign) => void }) {
  const hasVideo = Boolean(sign.videoUrl);
  return (
    <button
      type="button"
      onClick={() => onOpen(sign)}
      className="group text-left focus-visible:outline-none"
      aria-label={`Abrir sinal ${sign.name}, Dia ${String(sign.mission.dayNumber).padStart(2, "0")}`}
    >
      <Card noPadding className="overflow-hidden transition-shadow group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-primary">
        <div className="relative aspect-square bg-gradient-to-br from-primary-light to-surface-muted dark:from-primary/20 dark:to-slate-800">
          {hasVideo ? (
            <video
              src={sign.videoUrl}
              muted
              playsInline
              preload="metadata"
              aria-hidden
              tabIndex={-1}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Hand className="h-8 w-8 text-primary-dark dark:text-primary" aria-hidden />
            </div>
          )}
          <span className="absolute bottom-1.5 right-1.5 rounded-full bg-slate-900/70 px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
            Dia {String(sign.mission.dayNumber).padStart(2, "0")}
          </span>
          {sign.note ? (
            <span className="absolute left-1.5 top-1.5 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase text-slate-900">
              Nota
            </span>
          ) : null}
        </div>
        <div className="p-2.5">
          <p className="truncate text-sm font-semibold text-content">{sign.name}</p>
          <p className="truncate text-[11px] text-content-muted">{sign.category}</p>
        </div>
      </Card>
    </button>
  );
}

function SignDetailDialog({ sign, onClose }: { sign: ReviewSign | null; onClose: () => void }) {
  return (
    <Dialog
      open={Boolean(sign)}
      onClose={onClose}
      title={sign ? `Sinal: ${sign.name}` : "Sinal"}
      description={sign ? `${sign.category} • Dia ${String(sign.mission.dayNumber).padStart(2, "0")} — ${sign.mission.title}` : undefined}
      placement="bottom"
    >
      {sign ? (
        <div className="space-y-4">
          <LibrasVideoPlayer
            sign={{
              id: sign.id,
              missionId: sign.mission.id,
              name: sign.name,
              videoUrl: sign.videoUrl,
              executionTips: sign.executionTips,
              linguisticNotes: sign.linguisticNotes,
              orderIndex: sign.orderIndex,
              createdAt: "",
              isSaved: false,
            }}
          />

          <div>
            <h3 className="text-signal text-content">Como executar</h3>
            <p className="mt-1 text-guidance text-content-muted">
              {sign.executionTips || "Observe a orientação da palma e a expressão facial."}
            </p>
          </div>

          {sign.linguisticNotes ? (
            <div>
              <h3 className="text-signal text-content">Contexto linguístico</h3>
              <p className="mt-1 text-guidance text-content-muted">{sign.linguisticNotes}</p>
            </div>
          ) : null}

          <div>
            <h3 className="flex items-center gap-2 text-signal text-content">
              <Sparkles className="h-4 w-4 text-accent-hover" aria-hidden />
              Minha anotação
            </h3>
            {sign.note ? (
              <p className="mt-1 rounded-xl border border-line bg-surface px-3 py-2 text-guidance text-content">
                {sign.note}
              </p>
            ) : (
              <p className="mt-1 text-guidance text-content-muted">
                Você ainda não anotou nada neste dia.
              </p>
            )}
          </div>

          <Link to={`/missoes/${sign.mission.dayNumber}`} className="block">
            <Button variant="outline" fullWidth leftIcon={<BookOpen />}>
              Revisitar a Missão {String(sign.mission.dayNumber).padStart(2, "0")}
            </Button>
          </Link>
        </div>
      ) : null}
    </Dialog>
  );
}

/**
 * Revisão rápida — só os sinais das missões já concluídas.
 * Rota: /revisao (e alias /missoes).
 */
export function ReviewPage() {
  const review = useReview();
  const [selected, setSelected] = useState<ReviewSign | null>(null);
  const { catalog, filtered, filters, setQuery, setDay, setCategory, clearFilters, hasFilters } =
    review;

  if (review.loading) {
    return (
      <div className="space-y-5 animate-fade-up">
        <header>
          <h1 className="text-mission text-content">Revisão de Sinais</h1>
          <p className="mt-1 text-guidance text-content-muted">
            Pratique novamente os sinais que você já aprendeu.
          </p>
        </header>
        <ReviewSkeleton />
      </div>
    );
  }

  if (review.error) {
    return (
      <EmptyState
        icon={<AlertCircle aria-hidden />}
        title="Não foi possível carregar sua revisão"
        description={review.error}
        action={
          <Button variant="outline" onClick={review.reload}>
            Tentar novamente
          </Button>
        }
      />
    );
  }

  if (review.isEmptyCatalog) {
    return (
      <div className="space-y-5 animate-fade-up">
        <header>
          <h1 className="text-mission text-content">Revisão de Sinais</h1>
          <p className="mt-1 text-guidance text-content-muted">
            Seu catálogo pessoal de LIBRAS.
          </p>
        </header>
        <EmptyState
          icon={<BookOpen aria-hidden />}
          title="Seu catálogo está esperando por você"
          description="Complete sua primeira missão diária para desbloquear seu catálogo de revisão de sinais."
          action={
            <Link to="/missoes/1">
              <Button leftIcon={<Hand />}>Começar a Missão 01</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-up">
      <header>
        <h1 className="text-mission text-content">Revisão de Sinais</h1>
        <p className="mt-1 text-guidance text-content-muted">
          {catalog?.signs.length ?? 0} sinais liberados em {catalog?.days.length ?? 0} dia
          {catalog?.days.length === 1 ? "" : "s"} concluído{catalog?.days.length === 1 ? "" : "s"}.
        </p>
      </header>

      {/* Busca */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-content-muted"
          aria-hidden
        />
        <input
          type="search"
          value={filters.query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar sinal ou palavra-chave…"
          aria-label="Buscar sinal"
          className="h-touch w-full rounded-xl border border-line bg-surface-card pl-10 pr-10 text-guidance text-content placeholder:text-content-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        {filters.query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Limpar busca"
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-content-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        ) : null}
      </div>

      {/* Filtro por dia */}
      <div>
        <p className="mb-1.5 flex items-center gap-1.5 text-label uppercase text-content-muted">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden />
          Dia do desafio
        </p>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <FilterChip active={filters.day === "all"} onClick={() => setDay("all")}>
            Todos
          </FilterChip>
          {(catalog?.days ?? []).map((day) => (
            <FilterChip
              key={day}
              active={filters.day === day}
              onClick={() => setDay(day)}
            >
              Dia {String(day).padStart(2, "0")}
            </FilterChip>
          ))}
        </div>
      </div>

      {/* Filtro por categoria */}
      {(catalog?.categories.length ?? 0) > 1 ? (
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-label uppercase text-content-muted">
            <Filter className="h-3.5 w-3.5" aria-hidden />
            Categoria
          </p>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            <FilterChip active={filters.category === "all"} onClick={() => setCategory("all")}>
              Todas
            </FilterChip>
            {(catalog?.categories ?? []).map((category) => (
              <FilterChip
                key={category}
                active={filters.category === category}
                onClick={() => setCategory(category)}
              >
                {category}
              </FilterChip>
            ))}
          </div>
        </div>
      ) : null}

      {/* Grade */}
      <section aria-label="Sinais liberados" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-signal text-content">
            {hasFilters ? "Resultados" : "Todos os sinais"}
          </h2>
          <div className="flex items-center gap-2">
            <Badge variant="muted">{filtered.length}</Badge>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[12px] font-semibold text-primary-dark dark:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Limpar
              </button>
            ) : null}
          </div>
        </div>

        {filtered.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((sign) => (
              <SignTile key={sign.id} sign={sign} onOpen={setSelected} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Search aria-hidden />}
            title="Nenhum sinal encontrado"
            description={`Não encontramos resultados para “${filters.query || filters.category}”. Tente outra palavra ou remova os filtros.`}
            action={
              <Button variant="outline" onClick={clearFilters}>
                Limpar filtros
              </Button>
            }
          />
        )}
      </section>

      <SignDetailDialog sign={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-9 shrink-0 rounded-full border px-3 text-label font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        active
          ? "border-primary bg-primary text-white"
          : "border-line bg-surface-card text-content-muted hover:bg-surface-muted",
      )}
    >
      {children}
    </button>
  );
}
