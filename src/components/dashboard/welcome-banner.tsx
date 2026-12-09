import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export interface WelcomeBannerProps {
  /** Destino da Missão 01 (null se a trilha ainda não foi publicada). */
  href: string | null;
}

/** Estado vazio / primeiro acesso: acolhimento + CTA direto para o Dia 01. */
export function WelcomeBanner({ href }: WelcomeBannerProps) {
  return (
    <section
      aria-labelledby="welcome-title"
      className="rounded-2xl border border-accent/40 bg-accent-subtle p-4 dark:bg-accent/15"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-slate-900">
          <Sparkles className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 id="welcome-title" className="text-signal text-content">
            Bem-vindo ao LIBRAS SEM TRAVAR!
          </h2>
          <p className="mt-1 text-guidance text-content-muted">
            Sua jornada prática de 7 dias começa agora com uma micro-missão de apenas 5
            minutos.
          </p>
        </div>
      </div>

      {href ? (
        <Link to={href} className="mt-3 block">
          <Button variant="accent" fullWidth rightIcon={<ArrowRight />}>
            Começar o Dia 01 agora
          </Button>
        </Link>
      ) : null}
    </section>
  );
}
