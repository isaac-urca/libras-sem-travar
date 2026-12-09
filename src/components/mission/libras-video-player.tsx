import { Hand, Pause, Play, Repeat } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { MissionSignWithSaved } from "@/types/libras";

/** Velocidades oferecidas para o estudo do movimento. */
export const PLAYBACK_RATES = [0.5, 0.75, 1] as const;
type PlaybackRate = (typeof PLAYBACK_RATES)[number];

/**
 * Player de vídeo pensado para LIBRAS.
 *
 * - Proporção vertical (retrato), como os vídeos de sinalização costumam ser
 *   gravados: enquadra cabeça, tronco e mãos sem cortes.
 * - Loop contínuo ligado por padrão (a repetição é o jeito de memorizar).
 * - Velocidades 0.5x / 0.75x / 1.0x, aplicadas ao elemento <video>.
 * - Toque direto no vídeo pausa/reproduz.
 * - Skeleton suave enquanto o vídeo carrega; fallback quando o arquivo falha.
 */
export function LibrasVideoPlayer({
  sign,
  className,
}: {
  sign: MissionSignWithSaved | null;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [rate, setRate] = useState<PlaybackRate>(1);
  const [loop, setLoop] = useState(true);

  // Troca de sinal: reinicia o estado do player sem recarregar a página.
  useEffect(() => {
    setLoading(Boolean(sign?.videoUrl));
    setFailed(false);
    setPlaying(true);
  }, [sign?.id, sign?.videoUrl]);

  // Reflete loop e velocidade no elemento de vídeo.
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.loop = loop;
    el.playbackRate = rate;
  }, [loop, rate, sign?.id]);

  // Autoplay mudo: navegadores permitem iniciar sem gesto do usuário.
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !sign?.videoUrl) return;
    el.muted = true;
    const promise = el.play();
    if (promise?.catch) promise.catch(() => setPlaying(false));
  }, [sign?.id, sign?.videoUrl]);

  const togglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el || failed) return;
    if (el.paused) {
      void el.play().catch(() => setPlaying(false));
    } else {
      el.pause();
    }
  }, [failed]);

  const handleRate = useCallback((next: PlaybackRate) => {
    setRate(next);
    const el = videoRef.current;
    if (el) el.playbackRate = next;
  }, []);

  return (
    <div className={cn("space-y-3", className)}>
      <div className="relative mx-auto w-full overflow-hidden rounded-2xl border border-line bg-slate-900">
        <div className="relative aspect-[4/5] w-full">
          {/* Skeleton */}
          {loading && !failed ? (
            <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-slate-800 via-slate-700 to-slate-800">
              <div className="absolute inset-0 flex items-center justify-center">
                <Hand className="h-12 w-12 text-slate-500" aria-hidden />
              </div>
            </div>
          ) : null}

          {sign?.videoUrl && !failed ? (
            <video
              ref={videoRef}
              key={sign.id}
              src={sign.videoUrl}
              playsInline
              muted
              loop={loop}
              preload="metadata"
              aria-label={`Vídeo do sinal ${sign.name}`}
              onClick={togglePlay}
              onLoadedData={() => setLoading(false)}
              onCanPlay={() => setLoading(false)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onError={() => {
                setFailed(true);
                setLoading(false);
              }}
              className="h-full w-full cursor-pointer object-cover"
            />
          ) : null}

          {/* Fallback: sem vídeo disponível */}
          {failed || !sign?.videoUrl ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-800 to-slate-900 px-6 text-center text-slate-300">
              <Hand className="h-12 w-12 text-slate-500" aria-hidden />
              <p className="text-guidance">
                {failed
                  ? "Não foi possível carregar o vídeo agora."
                  : "Vídeo do sinal indisponível."}
              </p>
              <p className="text-label uppercase text-slate-400">
                Use as orientações abaixo para praticar
              </p>
            </div>
          ) : null}

          {/* Overlay: nome + play/pause */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent p-3">
            <div className="min-w-0">
              <p className="text-label uppercase text-slate-300">Sinal</p>
              <p className="truncate text-signal text-white">{sign?.name ?? "—"}</p>
            </div>
            {sign?.videoUrl && !failed ? (
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? "Pausar vídeo" : "Reproduzir vídeo"}
                className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/95 text-primary-dark shadow-md transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {playing ? (
                  <Pause className="h-5 w-5" aria-hidden />
                ) : (
                  <Play className="ml-0.5 h-5 w-5" aria-hidden />
                )}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Controles especializados */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setLoop((value) => !value)}
          aria-pressed={loop}
          className={cn(
            "inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-label uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
            loop
              ? "border-primary bg-primary-light text-primary-dark"
              : "border-line bg-surface-card text-content-muted",
          )}
        >
          <Repeat className="h-4 w-4" aria-hidden />
          Loop {loop ? "on" : "off"}
        </button>

        <div
          role="group"
          aria-label="Velocidade de reprodução"
          className="inline-flex overflow-hidden rounded-xl border border-line bg-surface-card"
        >
          {PLAYBACK_RATES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => handleRate(value)}
              aria-pressed={rate === value}
              className={cn(
                "h-10 px-3 text-label font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
                rate === value
                  ? "bg-primary text-white"
                  : "text-content-muted hover:bg-surface-muted",
              )}
            >
              {String(value)}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
