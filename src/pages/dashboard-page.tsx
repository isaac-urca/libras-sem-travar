import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardError, DashboardSkeleton } from "@/components/dashboard/dashboard-states";
import { DashboardMetrics } from "@/components/dashboard/dashboard-metrics";
import { MissionHero } from "@/components/dashboard/mission-hero";
import { MissionTrail } from "@/components/dashboard/mission-trail";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { WelcomeBanner } from "@/components/dashboard/welcome-banner";
import { useAuth } from "@/contexts/auth-context";
import { useDashboard } from "@/hooks/use-dashboard";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** "terça-feira, 8 de dezembro" (primeira letra maiúscula). */
function formatLongDate(date = new Date()): string {
  const formatted = dateFormatter.format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/**
 * Painel Principal do aluno (rota raiz autenticada `/`).
 *
 * Todos os números vêm do SQLite via `useDashboard`; a tela apenas escolhe
 * entre os estados de carregamento, erro e conteúdo.
 */
export function DashboardPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useDashboard();

  // Enquanto o hook não responde, mantemos um cabeçalho mínimo coerente.
  const fallbackName = user?.name ?? "";

  if (loading && !data) {
    return (
      <div className="space-y-5 animate-fade-up" aria-busy="true">
        <DashboardHeader
          greeting="Olá"
          firstName={fallbackName.trim().split(" ")[0] || "Aluno(a)"}
          journeyLabel="Desafio 7 Dias • Carregando…"
          fullName={fallbackName}
          avatarUrl={user?.avatarUrl ?? null}
          longDate={formatLongDate()}
        />
        <DashboardSkeleton />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="space-y-5 animate-fade-up">
        <DashboardHeader
          greeting="Olá"
          firstName={fallbackName.trim().split(" ")[0] || "Aluno(a)"}
          journeyLabel="Desafio 7 Dias"
          fullName={fallbackName}
          avatarUrl={user?.avatarUrl ?? null}
          longDate={formatLongDate()}
        />
        <DashboardError message={error} onRetry={reload} />
      </div>
    );
  }

  if (!data) return null;

  const {
    profile,
    totalMissions,
    completedCount,
    practiceDays,
    masteredSigns,
    greeting,
    journeyLabel,
    activeItem,
    isFirstAccess,
    isJourneyComplete,
    heroCtaLabel,
    heroHref,
    items,
    savedSigns,
  } = data;

  const firstDayHref = items[0]?.href ?? null;

  return (
    <div className="space-y-5 animate-fade-up">
      <DashboardHeader
        greeting={greeting.text}
        firstName={greeting.firstName}
        journeyLabel={journeyLabel}
        fullName={profile.fullName}
        avatarUrl={profile.avatarUrl}
        longDate={formatLongDate()}
      />

      {/* Erro ao atualizar em segundo plano: mantém o conteúdo e oferece retry. */}
      {error && !loading ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <span className="min-w-0 flex-1">Dados podem estar desatualizados.</span>
          <button
            type="button"
            onClick={reload}
            className="shrink-0 rounded-lg px-2 py-1 font-semibold underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      {isFirstAccess ? <WelcomeBanner href={firstDayHref} /> : null}

      <DashboardMetrics
        completedCount={completedCount}
        totalMissions={totalMissions}
        practiceDays={practiceDays}
        masteredSigns={masteredSigns}
      />

      <MissionHero
        activeItem={activeItem}
        ctaLabel={heroCtaLabel}
        href={heroHref}
        isJourneyComplete={isJourneyComplete}
        isFirstAccess={isFirstAccess}
      />

      <MissionTrail items={items} />

      <QuickActions savedSigns={savedSigns} masteredSigns={masteredSigns} />
    </div>
  );
}
