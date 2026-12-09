import { ArrowLeft, ArrowRight, CheckCircle2, Hand, Sparkles, Trophy } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { MissionWithContent } from "@/types/libras";

/** Mensagens motivacionais por dia concluído. */
const DAY_MESSAGES: Record<number, string> = {
  1: "Primeiro passo dado! Você já sabe abrir uma conversa em LIBRAS.",
  2: "Cumprimentos na ponta dos dedos. Cada dia fica mais natural.",
  3: "Você já consegue perguntar sobre o outro. Isso é conversa de verdade!",
  4: "Família é afeto. Você está aprendendo a falar sobre quem importa.",
  5: "Expressão facial é gramática. Você deu um salto na fluência.",
  6: "Situações do dia a dia resolvidas. Confiança crescente!",
  7: "Diálogo completo! Sua primeira interação inteira em LIBRAS.",
};

/** Paleta sutil do confete (tokens do design system). */
const CONFETTI_COLORS = ["#0D9488", "#F59E0B", "#10B981", "#0F766E", "#FBBF24"];

interface ConfettiPiece {
  left: number;
  delay: number;
  duration: number;
  size: number;
  color: string;
  rotate: number;
  rounded: boolean;
}

/** Confete puramente CSS: leve, sem dependências, respeita prefers-reduced-motion. */
function Confetti() {
  const pieces = useMemo<ConfettiPiece[]>(() => {
    return Array.from({ length: 28 }, (_, index) => {
      const seed = index * 37;
      return {
        left: (seed % 97) + 1,
        delay: (index % 8) * 120,
        duration: 2200 + ((seed * 13) % 1400),
        size: 6 + (seed % 7),
        color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
        rotate: (seed * 17) % 360,
        rounded: index % 3 === 0,
      };
    });
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"
      aria-hidden
    >
      {pieces.map((piece, index) => (
        <span
          key={index}
          className="mission-confetti absolute top-[-10%] block"
          style={{
            left: `${piece.left}%`,
            width: piece.size,
            height: piece.size * (piece.rounded ? 1 : 1.6),
            backgroundColor: piece.color,
            borderRadius: piece.rounded ? "9999px" : "2px",
            animationDelay: `${piece.delay}ms`,
            animationDuration: `${piece.duration}ms`,
            transform: `rotate(${piece.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Passo 3 — Celebração da conclusão (já persistida no SQLite antes de
 * renderizar, com o estado local atualizado de forma otimista).
 */
export function MissionCelebration({
  mission,
  nextDay,
  totalMissions,
}: {
  mission: MissionWithContent;
  nextDay: number | null;
  totalMissions: number;
}) {
  const isFinalDay = mission.dayNumber >= totalMissions;

  return (
    <div className="relative space-y-4 animate-fade-up">
      <Confetti />

      <Card className="relative overflow-hidden border-primary/30 bg-gradient-to-br from-primary-light via-surface-card to-surface-card text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-white shadow-md">
          <Trophy className="h-8 w-8" aria-hidden />
        </div>
        <Badge variant="success" className="mt-3">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
          Missão concluída
        </Badge>
        <h2 className="mt-2 text-mission text-content">
          {isFinalDay ? "Jornada completa!" : `Dia ${String(mission.dayNumber).padStart(2, "0")} dominado!`}
        </h2>
        <p className="mx-auto mt-1 max-w-[30ch] text-guidance text-content-muted">
          {DAY_MESSAGES[mission.dayNumber] ?? "Mais um dia de prática concluído. Continue assim!"}
        </p>
      </Card>

      <Card>
        <h3 className="flex items-center gap-2 text-signal text-content">
          <Sparkles className="h-4 w-4 text-accent" aria-hidden />
          Sinais dominados hoje
        </h3>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {mission.signs.map((sign) => (
            <li key={sign.id}>
              <Badge variant="default">
                <Hand className="h-3 w-3" aria-hidden />
                {sign.name}
              </Badge>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-guidance text-content-muted">
          {mission.signs.length} sinal{mission.signs.length === 1 ? "" : "s"} trabalhado
          {mission.signs.length === 1 ? "" : "s"} hoje. Revise quando quiser na aba de revisão.
        </p>
      </Card>

      <div className="space-y-2 pb-safe">
        {nextDay ? (
          <Link to={`/missoes/${nextDay}`} className="block">
            <Button size="lg" fullWidth rightIcon={<ArrowRight />}>
              Avançar para o Dia {String(nextDay).padStart(2, "0")}
            </Button>
          </Link>
        ) : (
          <Link to="/revisao" className="block">
            <Button size="lg" fullWidth rightIcon={<ArrowRight />}>
              Revisar meus sinais
            </Button>
          </Link>
        )}
        <Link to="/" className="block">
          <Button variant="outline" fullWidth leftIcon={<ArrowLeft />}>
            Voltar ao Início
          </Button>
        </Link>
      </div>
    </div>
  );
}
