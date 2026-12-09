import { ArrowRight, CalendarCheck, Flame, PlayCircle, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { MissionCard } from "@/components/mission-card";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { JOURNEY_PROGRESS, MISSIONS } from "@/data/missions";

export function HomePage() {
  const today = MISSIONS[0];
  const progress = (JOURNEY_PROGRESS.completedDays / JOURNEY_PROGRESS.totalDays) * 100;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Boas-vindas */}
      <section
        aria-labelledby="welcome-title"
        className="rounded-2xl bg-gradient-to-br from-primary to-primary-dark p-5 text-white shadow-md"
      >
        <Badge variant="outline" className="border-white/30 bg-white/10 text-white">
          <Sparkles className="h-3.5 w-3.5" aria-hidden />
          Seu primeiro passo
        </Badge>
        <h1 id="welcome-title" className="mt-3 text-balance text-xl font-extrabold leading-snug">
          Aprenda LIBRAS praticando 5 minutos por dia
        </h1>
        <p className="mt-2 text-guidance text-primary-light">
          Sete dias, sinais do cotidiano e muita prática guiada. Vamos juntos?
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-white/10 px-3 py-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Flame className="h-5 w-5 text-accent" aria-hidden />
            {JOURNEY_PROGRESS.currentStreak} dia de sequência
          </div>
          <span className="text-label uppercase text-primary-light">
            {JOURNEY_PROGRESS.completedDays}/{JOURNEY_PROGRESS.totalDays} dias
          </span>
        </div>

        <Link
          to={`/missao/${today.id}`}
          className="mt-4 inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-guidance font-semibold text-slate-900 shadow-sm transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
        >
          <PlayCircle className="h-5 w-5" aria-hidden />
          Começar missão de hoje
        </Link>
      </section>

      {/* Missão de hoje */}
      <section aria-labelledby="today-title" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="today-title" className="text-signal text-content">
            Missão de hoje
          </h2>
          <Badge variant="accent">
            <CalendarCheck className="h-3.5 w-3.5" aria-hidden />
            Dia 01
          </Badge>
        </div>

        <Card className="border-primary/30">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
              <PlayCircle className="h-6 w-6" aria-hidden />
            </div>
            <div className="min-w-0">
              <p className="text-label uppercase text-content-muted">Dia 01</p>
              <h3 className="text-signal text-content">{today.title}</h3>
              <p className="mt-0.5 text-guidance text-content-muted">{today.subtitle}</p>
            </div>
          </div>

          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Sinais da missão">
            {today.signs.map((sign) => (
              <li key={sign}>
                <Badge variant="outline">{sign}</Badge>
              </li>
            ))}
          </ul>

          <div className="mt-4">
            <ProgressBar value={0} label="Progresso da missão" showValue />
          </div>

          <Link
            to={`/missao/${today.id}`}
            className="mt-4 inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-guidance font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            Iniciar agora
            <ArrowRight className="h-5 w-5" aria-hidden />
          </Link>
        </Card>
      </section>

      {/* Progresso geral */}
      <section aria-labelledby="progress-title" className="space-y-2">
        <h2 id="progress-title" className="text-signal text-content">
          Sua jornada
        </h2>
        <Card compact>
          <ProgressBar
            value={progress}
            label={`${JOURNEY_PROGRESS.completedDays} de ${JOURNEY_PROGRESS.totalDays} dias concluídos`}
            showValue
          />
        </Card>
      </section>

      {/* Trilha dos 7 dias */}
      <section aria-labelledby="trail-title" className="space-y-3">
        <h2 id="trail-title" className="text-signal text-content">
          Trilha dos 7 dias
        </h2>
        <div className="space-y-3">
          {MISSIONS.map((mission, index) => (
            <MissionCard
              key={mission.id}
              mission={mission}
              timeline
              isLast={index === MISSIONS.length - 1}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
