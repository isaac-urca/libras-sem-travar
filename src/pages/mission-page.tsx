import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Hand,
  Lightbulb,
  Lock,
  MessageSquareQuote,
  Pencil,
  PlayCircle,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LibrasVideoPlayer } from "@/components/mission/libras-video-player";
import { MissionCelebration } from "@/components/mission/mission-celebration";
import { MissionSteps } from "@/components/mission/mission-steps";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/contexts/toast-context";
import { useMission, type MissionStep } from "@/hooks/use-mission";
import { cn } from "@/lib/utils";
import type { MissionWithContent } from "@/types/libras";

const NOTE_MAX = 4000;

function MissionHeader({
  mission,
  step,
  onSelectStep,
  practiceEnabled,
}: {
  mission: MissionWithContent;
  step: MissionStep;
  onSelectStep: (step: MissionStep) => void;
  practiceEnabled: boolean;
}) {
  const progressByStep = step === "learn" ? 33 : step === "practice" ? 66 : 100;

  return (
    <header className="sticky top-0 z-20 -mx-4 border-b border-line bg-surface/95 px-4 pb-3 pt-3 backdrop-blur">
      <div className="flex items-center gap-2">
        <Link
          to="/"
          aria-label="Voltar para o painel"
          className="flex h-touch w-touch shrink-0 items-center justify-center rounded-xl border border-line bg-surface-card text-content transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-label uppercase text-content-muted">
            Missão {String(mission.dayNumber).padStart(2, "0")} de 07
          </p>
          <h1 className="truncate text-signal text-content">{mission.title}</h1>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-label uppercase text-content-muted">
          <Clock className="h-3.5 w-3.5" aria-hidden />
          {mission.estimatedTimeMinutes} min
        </span>
      </div>

      <div className="mt-3">
        <MissionSteps step={step} onSelect={onSelectStep} practiceEnabled={practiceEnabled} />
        <ProgressBar
          value={progressByStep}
          label="Progresso da missão"
          size="sm"
          className="mt-2"
        />
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Passo 1 — Aprender                                                  */
/* ------------------------------------------------------------------ */

function LearnStep({ hook }: { hook: ReturnType<typeof useMission> }) {
  const { mission, selectedSign, selectSign, goNext } = hook;
  if (!mission) return null;

  return (
    <section className="space-y-4 animate-fade-up" aria-labelledby="learn-heading">
      <div>
        <h2 id="learn-heading" className="flex items-center gap-2 text-signal text-content">
          <PlayCircle className="h-5 w-5 text-primary" aria-hidden />
          Assista e observe
        </h2>
        <p className="mt-1 text-guidance text-content-muted">
          Toque no vídeo para pausar. Use o loop para repetir o movimento e reduza a
          velocidade quando precisar estudar cada detalhe.
        </p>
      </div>

      <LibrasVideoPlayer sign={selectedSign} />

      {/* Carrossel de sinais do dia */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-signal text-content">Sinais de hoje</h3>
          <Badge variant="muted">{mission.signs.length}</Badge>
        </div>
        <div
          className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1"
          role="list"
          aria-label="Sinais da missão"
        >
          {mission.signs.map((sign, index) => {
            const active = sign.id === selectedSign?.id;
            return (
              <button
                key={sign.id}
                type="button"
                role="listitem"
                onClick={() => selectSign(sign.id)}
                aria-pressed={active}
                className={cn(
                  "flex w-32 shrink-0 snap-start flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  active
                    ? "border-primary bg-primary-light"
                    : "border-line bg-surface-card hover:bg-surface-muted",
                )}
              >
                <span className="flex w-full items-center justify-between">
                  <span className="text-label uppercase text-content-muted">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <Hand
                    className={cn(
                      "h-4 w-4",
                      active ? "text-primary-dark" : "text-content-muted",
                    )}
                    aria-hidden
                  />
                </span>
                <span
                  className={cn(
                    "line-clamp-2 text-[13px] font-semibold",
                    active ? "text-primary-dark" : "text-content",
                  )}
                >
                  {sign.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Detalhe pedagógico do sinal */}
      {selectedSign ? (
        <div className="space-y-3">
          <Card>
            <h3 className="flex items-center gap-2 text-signal text-content">
              <BookOpenCheck className="h-4 w-4 text-primary" aria-hidden />
              Contexto linguístico
            </h3>
            <p className="mt-1.5 text-guidance text-content-muted">
              {selectedSign.linguisticNotes || "Sem observações linguísticas para este sinal."}
            </p>
          </Card>

          <Card className="border-accent/40 bg-accent-subtle/40">
            <h3 className="flex items-center gap-2 text-signal text-content">
              <Lightbulb className="h-4 w-4 text-accent-hover" aria-hidden />
              Pontos de atenção
            </h3>
            <p className="mt-1.5 text-guidance text-content-muted">
              {selectedSign.executionTips ||
                "Observe a orientação da palma e a expressão facial."}
            </p>
            <p className="mt-2 text-label uppercase text-content-muted">
              Palma • ponto de articulação • expressão facial
            </p>
          </Card>

          <Card>
            <h3 className="flex items-center gap-2 text-signal text-content">
              <MessageSquareQuote className="h-4 w-4 text-primary" aria-hidden />
              Exemplo de uso
            </h3>
            <p className="mt-1.5 text-guidance text-content-muted">
              “{selectedSign.name}” costuma aparecer em{" "}
              {mission.dayNumber === 1
                ? "um primeiro contato: olhe nos olhos, sinalize e sorria."
                : `situações de "${mission.title.toLowerCase()}" — use com expressão facial e contato visual.`}
            </p>
          </Card>
        </div>
      ) : null}

      <div className="pb-safe pt-1">
        <Button size="lg" fullWidth onClick={goNext} rightIcon={<ArrowRight />}>
          Avançar para a Prática
        </Button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Passo 2 — Praticar                                                  */
/* ------------------------------------------------------------------ */

function NotesBlock({ hook }: { hook: ReturnType<typeof useMission> }) {
  const { note, noteDraft, setNoteDraft, noteDirty, noteSaving, saveNote, deleteNote } = hook;
  const toast = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleSave() {
    const ok = await saveNote();
    if (ok) toast.success("Anotação salva");
    else toast.error("Não foi possível salvar sua anotação.");
  }

  async function handleDelete() {
    const ok = await deleteNote();
    setConfirmDelete(false);
    if (ok) toast.success("Anotação excluída");
    else toast.error("Não foi possível excluir sua anotação.");
  }

  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-signal text-content">
          <Pencil className="h-4 w-4 text-primary" aria-hidden />
          Minhas anotações
        </h3>
        {note ? (
          <Badge variant="success">
            <CheckCircle2 className="h-3 w-3" aria-hidden />
            Salva
          </Badge>
        ) : (
          <Badge variant="muted">Opcional</Badge>
        )}
      </div>
      <p className="mt-1 text-guidance text-content-muted">
        Registre lembretes, dúvidas ou como você memorizou cada sinal.
      </p>

      <label htmlFor="mission-note" className="sr-only">
        Anotações da missão
      </label>
      <textarea
        id="mission-note"
        value={noteDraft}
        maxLength={NOTE_MAX}
        onChange={(event) => setNoteDraft(event.target.value)}
        rows={5}
        placeholder="Ex.: lembrar de virar a palma para dentro e sorrir no fim do sinal…"
        className="mt-2 w-full resize-y rounded-xl border border-line bg-surface px-3 py-2.5 text-guidance text-content placeholder:text-content-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      />

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] text-content-muted">
          {noteDraft.length}/{NOTE_MAX} • {noteDirty ? "alterações não salvas" : "tudo salvo"}
        </span>
        <div className="flex gap-2">
          {note ? (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Trash2 />}
              onClick={() => setConfirmDelete(true)}
              disabled={noteSaving}
            >
              Excluir
            </Button>
          ) : null}
          <Button
            size="sm"
            leftIcon={<Save />}
            onClick={handleSave}
            disabled={!noteDirty || noteSaving}
          >
            {noteSaving ? "Salvando…" : "Salvar Nota"}
          </Button>
        </div>
      </div>

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Excluir anotação?"
        description="Esta ação remove o texto que você escreveu para esta missão."
      >
        <div className="flex gap-2">
          <Button variant="outline" fullWidth onClick={() => setConfirmDelete(false)}>
            Cancelar
          </Button>
          <Button variant="success" fullWidth onClick={handleDelete}>
            Excluir
          </Button>
        </div>
      </Dialog>
    </Card>
  );
}

function PracticeStep({ hook }: { hook: ReturnType<typeof useMission> }) {
  const { mission, practices, checkedItems, toggleCheck, practicedCount, practiceDone, selectedSign, goNext } =
    hook;
  if (!mission) return null;

  const primaryPractice = practices[0];
  const checklist =
    practices.length > 0
      ? practices
      : [
          {
            id: "self-1",
            title: "Execute cada sinal da missão",
            instruction: "Repita todos os sinais do dia diante do espelho ou da câmera.",
          },
        ];

  return (
    <section className="space-y-4 animate-fade-up" aria-labelledby="practice-heading">
      <div>
        <h2 id="practice-heading" className="flex items-center gap-2 text-signal text-content">
          <Sparkles className="h-5 w-5 text-accent" aria-hidden />
          Situação do dia
        </h2>
        <p className="mt-1 text-guidance text-content-muted">
          Agora é a sua vez: pratique sozinho, sem pressa, e marque o que já conseguiu.
        </p>
      </div>

      <Card className="bg-gradient-to-br from-primary-light via-surface-card to-surface-card">
        <p className="text-label uppercase text-primary-dark">Cenário</p>
        <p className="mt-1 text-guidance font-medium text-content">
          {primaryPractice?.scenarioPrompt ||
            "Você encontrou uma pessoa surda e vai iniciar uma conversa rápida."}
        </p>
        {primaryPractice?.instruction ? (
          <p className="mt-2 border-t border-line/60 pt-2 text-guidance text-content-muted">
            {primaryPractice.instruction}
          </p>
        ) : null}
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-signal text-content">Checklist de autoavaliação</h3>
          <Badge variant={practiceDone ? "success" : "muted"}>
            {practicedCount}/{checklist.length}
          </Badge>
        </div>
        <p className="mt-1 text-guidance text-content-muted">
          Marque conforme pratica diante do espelho ou da câmera.
        </p>

        <ul className="mt-3 space-y-3">
          {checklist.map((item) => (
            <li key={item.id} className="rounded-xl border border-line bg-surface px-3 py-2.5">
              <Checkbox
                checked={Boolean(checkedItems[item.id])}
                onChange={() => toggleCheck(item.id)}
                label={
                  <span className="block">
                    <span
                      className={cn(
                        "block font-semibold",
                        checkedItems[item.id]
                          ? "text-primary-dark line-through decoration-primary/50 dark:text-primary"
                          : "text-content",
                      )}
                    >
                      {item.title}
                    </span>
                    {item.instruction ? (
                      <span className="mt-0.5 block text-[13px] leading-snug text-content-muted">
                        {item.instruction}
                      </span>
                    ) : null}
                  </span>
                }
              />
            </li>
          ))}
        </ul>
      </Card>

      {selectedSign ? (
        <div className="flex items-center gap-2 rounded-xl border border-line bg-surface-card px-3 py-2">
          <Hand className="h-4 w-4 shrink-0 text-primary" aria-hidden />
          <p className="text-[13px] text-content-muted">
            Foque em <span className="font-semibold text-content">{selectedSign.name}</span>:{" "}
            {selectedSign.executionTips}
          </p>
        </div>
      ) : null}

      <NotesBlock hook={hook} />

      <div className="pb-safe pt-1">
        <Button
          variant="success"
          size="lg"
          fullWidth
          onClick={goNext}
          disabled={!practiceDone}
          leftIcon={<CheckCircle2 />}
        >
          Finalizar Missão
        </Button>
        {!practiceDone ? (
          <p className="mt-2 text-center text-[12px] text-content-muted">
            Marque pelo menos um item do checklist para continuar.
          </p>
        ) : null}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Passo 3 — Concluir (confirmação ou celebração)                      */
/* ------------------------------------------------------------------ */

function CompleteStep({ hook }: { hook: ReturnType<typeof useMission> }) {
  const { mission, completing, actionError, complete, days } = hook;
  if (!mission) return null;

  const totalMissions = days.length || 7;

  if (mission.status === "completed") {
    return (
      <MissionCelebration mission={mission} nextDay={hook.nextDay} totalMissions={totalMissions} />
    );
  }

  return (
    <section className="space-y-4 animate-fade-up" aria-labelledby="complete-heading">
      <Card className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-subtle text-accent-hover">
          <Sparkles className="h-7 w-7" aria-hidden />
        </div>
        <h2 id="complete-heading" className="mt-3 text-mission text-content">
          Tudo pronto para concluir!
        </h2>
        <p className="mx-auto mt-1 max-w-[30ch] text-guidance text-content-muted">
          Ao concluir, seu progresso é salvo no seu perfil e a próxima missão do desafio
          é liberada.
        </p>

        <ul className="mt-4 flex flex-wrap justify-center gap-1.5">
          {mission.signs.map((sign) => (
            <li key={sign.id}>
              <Badge variant="default">{sign.name}</Badge>
            </li>
          ))}
        </ul>
      </Card>

      {actionError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {actionError}
        </div>
      ) : null}

      <div className="space-y-2 pb-safe">
        <Button
          variant="success"
          size="lg"
          fullWidth
          onClick={() => void complete()}
          disabled={completing}
          leftIcon={<CheckCircle2 />}
        >
          {completing ? "Concluindo…" : "Concluir Missão"}
        </Button>
        <Button variant="outline" fullWidth onClick={() => hook.setStep("practice")}>
          Revisar a prática
        </Button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Estados: carregando, erro e bloqueio                                */
/* ------------------------------------------------------------------ */

function MissionSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-2.5 w-full" />
      </div>
      <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
      <div className="flex gap-2">
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-32" />
      </div>
      <Skeleton className="h-24 w-full rounded-2xl" />
      <Skeleton className="h-24 w-full rounded-2xl" />
      <span className="sr-only">Carregando missão…</span>
    </div>
  );
}

/**
 * Tela de execução da missão diária — 3 momentos pedagógicos.
 * Rota: /missoes/:id (dia 1..7 ou id real da missão).
 */
export function MissionPage() {
  const { id } = useParams<{ id: string }>();
  const hook = useMission(id);
  const { mission, loading, error, lock, step, setStep, practiceDone, reload } = hook;
  const { info: showInfo } = useToast();

  // Aviso amigável quando o dia ainda está bloqueado (pré-requisito).
  // `showInfo` é estável no provider — não entra nas dependências.
  const warned = useRef(false);
  useEffect(() => {
    if (!loading && mission && lock.locked && !warned.current) {
      warned.current = true;
      showInfo(`Complete o Dia ${String(lock.requiredDay).padStart(2, "0")} antes de avançar.`);
    }
  }, [loading, mission, lock.locked, lock.requiredDay]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="flex min-h-full flex-col gap-4">
        <MissionSkeleton />
      </div>
    );
  }

  if (error || !mission) {
    return (
      <EmptyState
        icon={<Hand aria-hidden />}
        title="Missão não encontrada"
        description={error ?? "Não encontramos essa missão na jornada."}
        action={
          <div className="flex gap-2">
            <Button variant="outline" leftIcon={<ArrowLeft />} onClick={reload}>
              Tentar novamente
            </Button>
            <Link to="/">
              <Button>Voltar ao painel</Button>
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <div className="flex min-h-full flex-col gap-4">
      <MissionHeader
        mission={mission}
        step={step}
        onSelectStep={setStep}
        practiceEnabled={practiceDone || mission.status === "completed"}
      />

      {lock.locked ? (
        <EmptyState
          icon={<Lock aria-hidden />}
          title={`Conteúdo do Dia ${String(mission.dayNumber).padStart(2, "0")} bloqueado`}
          description={`Complete o Dia ${String(lock.requiredDay).padStart(
            2,
            "0",
          )} antes de avançar para este conteúdo. A jornada segue uma ordem que faz o aprendizado render mais.`}
          action={
            <Link to={`/missoes/${lock.requiredDay}`}>
              <Button leftIcon={<ArrowRight />}>
                Ir para o Dia {String(lock.requiredDay).padStart(2, "0")}
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          {step === "learn" ? <LearnStep hook={hook} /> : null}
          {step === "practice" ? <PracticeStep hook={hook} /> : null}
          {step === "celebrate" ? <CompleteStep hook={hook} /> : null}
        </>
      )}
    </div>
  );
}
