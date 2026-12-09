import { ArrowRight, Clock, PartyPopper, PlayCircle, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import type { JourneyItem } from "@/hooks/use-dashboard";

export interface MissionHeroProps {
  activeItem: JourneyItem | null;
  ctaLabel: string;
  href: string | null;
  isJourneyComplete: boolean;
  isFirstAccess: boolean;
}

/**
 * Destaque do painel: a missão do dia (ou revisão geral ao concluir o desafio).
 * O fundo em gradiente primary marca a prioridade e o CTA tem área de toque
 * ampla e alto contraste.
 */
export function MissionHero({
  activeItem,
  ctaLabel,
  href,
  isJourneyComplete,
  isFirstAccess,
}: MissionHeroProps) {
  if (!activeItem && !isJourneyComplete) {
    // Trilha ainda não publicada: mantém o hero sem CTA quebrado.
    return null;
  }

  const mission = activeItem?.mission ?? null;
  const dayNumber = activeItem?.dayNumber ?? 7;
  const dayLabel = `MISSÃO DO DIA ${String(dayNumber).padStart(2, "0")}`;
  const duration = mission?.estimatedTimeMinutes ?? 5;
  const title = mission ? `Dia ${String(dayNumber).padStart(2, "0")} — ${mission.title}` : "Revisar todas as missões";
  const description =
    mission?.objective?.trim() ||
    mission?.subtitle?.trim() ||
    "Revise os sinais que você aprendeu e mantenha a prática no dia a dia.";

  const Icon = isJourneyComplete ? PartyPopper : isFirstAccess ? Sparkles : PlayCircle;

  return (
    <section aria-labelledby="hero-mission-title">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary to-primary-dark p-5 text-white shadow-md ring-1 ring-primary-dark/20">
        {/* Textura decorativa sutil */}
        <span
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl"
        />

        <div className="relative flex flex-col gap-3">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-label uppercase text-white">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {isJourneyComplete ? "DESAFIO CONCLUÍDO • REVISÃO" : `${dayLabel} • ${duration} MINUTOS`}
          </span>

          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
              <Icon className="h-6 w-6" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2
                id="hero-mission-title"
                className="text-balance text-lg font-extrabold leading-snug"
              >
                {title}
              </h2>
              <p className="mt-1 line-clamp-3 text-guidance text-primary-light">{description}</p>
            </div>
          </div>

          {href ? (
            <Link
              to={href}
              className="mt-1 inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-guidance font-bold text-slate-900 shadow-sm transition-colors hover:bg-accent-hover active:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
            >
              {ctaLabel}
              <ArrowRight className="h-5 w-5" aria-hidden />
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
