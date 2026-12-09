/**
 * useMission — estado completo da tela de execução da missão diária.
 *
 * Carrega o conteúdo do dia direto do SQLite (`GET /missions/:id`), deriva a
 * trilha dos 3 momentos pedagógicos (Aprender → Praticar → Concluir) e expõe
 * as ações que persistem progresso e notas.
 *
 * Regras de acesso (proteção de dias):
 *   - o dia só é liberado quando os anteriores estão concluídos;
 *   - dias já concluídos podem ser revisitados sem perder registros.
 *
 * A tela pode ser aberta pelo número do dia (`/missoes/3`) ou pelo id real da
 * missão (`/missoes/<uuid>` — usado pelos cards do Dashboard).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/auth-api";
import {
  completeMission,
  deleteMissionNote,
  getMissionDetails,
  getMissionsWithUserProgress,
  saveMissionNote,
  startMission,
} from "@/services/libras-service";
import type {
  MissionPractice,
  MissionSignWithSaved,
  MissionStatus,
  MissionWithContent,
  MissionWithProgress,
} from "@/types/libras";

export type MissionStep = "learn" | "practice" | "celebrate";

export const MISSION_STEPS: { id: MissionStep; label: string }[] = [
  { id: "learn", label: "Aprender" },
  { id: "practice", label: "Praticar" },
  { id: "celebrate", label: "Concluir" },
];

/** Item mínimo da jornada usado para montar a trilha de liberação. */
interface DayState {
  dayNumber: number;
  status: MissionStatus;
}

export interface DayLock {
  locked: boolean;
  /** Dia que precisa ser concluído antes (quando bloqueado). */
  requiredDay: number;
}

/**
 * Um dia está liberado quando todos os anteriores estão concluídos.
 * Missões já concluídas nunca aparecem como bloqueadas (revisita livre).
 */
export function resolveDayLock(dayNumber: number, days: DayState[]): DayLock {
  const current = days.find((day) => day.dayNumber === dayNumber);
  if (current?.status === "completed") return { locked: false, requiredDay: 0 };

  const pendingBefore = days
    .filter((day) => day.dayNumber < dayNumber && day.status !== "completed")
    .sort((a, b) => a.dayNumber - b.dayNumber);

  if (pendingBefore.length === 0) return { locked: false, requiredDay: 0 };
  return { locked: true, requiredDay: pendingBefore[0].dayNumber };
}

export interface UseMissionResult {
  mission: MissionWithContent | null;
  /** Lista ordenada da jornada, usada na proteção e no "próximo dia". */
  days: MissionWithProgress[];
  lock: DayLock;
  /** Próximo dia já liberado para continuar a jornada. */
  nextDay: number | null;
  loading: boolean;
  error: string | null;
  step: MissionStep;
  setStep: (step: MissionStep) => void;
  /** Avança para o passo seguinte (valida a prática). */
  goNext: () => void;
  goBack: () => void;

  selectedSignId: string | null;
  selectedSign: MissionSignWithSaved | null;
  selectSign: (signId: string) => void;

  practices: MissionPractice[];
  checkedItems: Record<string, boolean>;
  toggleCheck: (practiceId: string) => void;
  practicedCount: number;
  practiceDone: boolean;

  note: string;
  noteDraft: string;
  setNoteDraft: (value: string) => void;
  noteDirty: boolean;
  noteSaving: boolean;
  saveNote: () => Promise<boolean>;
  deleteNote: () => Promise<boolean>;
  /** Rascunho de nota para persistir junto da conclusão. */
  flushNote: () => Promise<void>;

  completing: boolean;
  actionError: string | null;
  complete: () => Promise<boolean>;
  reload: () => void;
}

interface LoadedMission {
  mission: MissionWithContent;
  days: MissionWithProgress[];
}

const STEP_KEY = "libras:mission-step";

function readSavedStep(): MissionStep {
  if (typeof window === "undefined") return "learn";
  const value = window.sessionStorage.getItem(STEP_KEY);
  return value === "practice" || value === "celebrate" || value === "learn" ? value : "learn";
}

export function useMission(dayParam: string | undefined): UseMissionResult {
  const [loaded, setLoaded] = useState<LoadedMission | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const [step, setStepState] = useState<MissionStep>(readSavedStep);
  const [selectedSignId, setSelectedSignId] = useState<string | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");
  const [noteDraft, setNoteDraft] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  /* ---------------- Carregamento ---------------- */
  useEffect(() => {
    const param = (dayParam ?? "").trim();
    let cancelled = false;

    if (!param) {
      setLoaded(null);
      setLoading(false);
      setError("Missão não encontrada.");
      return;
    }

    setLoading(true);
    setError(null);

    (async () => {
      try {
        const days = (await getMissionsWithUserProgress()).sort(
          (a, b) => a.dayNumber - b.dayNumber,
        );
        // A rota aceita o número do dia ou o id real da missão.
        const target =
          days.find((mission) => mission.id === param) ??
          days.find((mission) => String(mission.dayNumber) === param) ??
          null;

        if (!target) {
          if (!cancelled && mounted.current) {
            setLoaded(null);
            setError("Não encontramos essa missão na jornada.");
          }
          return;
        }

        const mission = await getMissionDetails(target.id);
        if (cancelled || !mounted.current) return;

        setLoaded({ mission, days });
        setNote(mission.note ?? "");
        setNoteDraft(mission.note ?? "");
        setSelectedSignId(mission.signs[0]?.id ?? null);

        // Missão já concluída (revisita): reabre no passo de prática.
        if (mission.status === "completed") {
          setStepState("practice");
          window.sessionStorage.setItem(STEP_KEY, "practice");
        }

        // Região do "Praticar": garante o status in_progress no SQLite.
        if (mission.status === "not_started") {
          void startMission(mission.id).catch(() => {
            /* silencioso: concluir a missão também cria o registro */
          });
        }
      } catch (err) {
        if (cancelled || !mounted.current) return;
        setLoaded(null);
        setError(getErrorMessage(err));
      } finally {
        if (!cancelled && mounted.current) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dayParam, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  const mission = loaded?.mission ?? null;
  const days = loaded?.days ?? [];

  const lock = useMemo<DayLock>(() => {
    if (!mission) return { locked: false, requiredDay: 0 };
    return resolveDayLock(
      mission.dayNumber,
      days.map((day) => ({ dayNumber: day.dayNumber, status: day.status })),
    );
  }, [mission, days]);

  const nextDay = useMemo<number | null>(() => {
    if (!mission) return null;
    const completed = new Set(
      days.filter((day) => day.status === "completed").map((day) => day.dayNumber),
    );
    // A missão atual passa a contar como concluída depois da celebração.
    completed.add(mission.dayNumber);

    const upcoming = days
      .filter((day) => day.dayNumber > mission.dayNumber)
      .sort((a, b) => a.dayNumber - b.dayNumber);

    for (const day of upcoming) {
      const allBeforeDone = days
        .filter((other) => other.dayNumber < day.dayNumber)
        .every((other) => completed.has(other.dayNumber));
      if (allBeforeDone) return day.dayNumber;
      break;
    }
    return null;
  }, [mission, days]);

  const selectedSign = useMemo(() => {
    if (!mission) return null;
    return mission.signs.find((sign) => sign.id === selectedSignId) ?? mission.signs[0] ?? null;
  }, [mission, selectedSignId]);

  const selectSign = useCallback((signId: string) => {
    setSelectedSignId(signId);
  }, []);

  const setStep = useCallback((next: MissionStep) => {
    setStepState(next);
    window.sessionStorage.setItem(STEP_KEY, next);
  }, []);

  const practices = mission?.practices ?? [];
  const practicedCount = practices.filter((practice) => checkedItems[practice.id]).length;
  const practiceDone = practices.length > 0 ? practicedCount > 0 : false;

  const toggleCheck = useCallback((practiceId: string) => {
    setCheckedItems((current) => ({ ...current, [practiceId]: !current[practiceId] }));
  }, []);

  const goNext = useCallback(() => {
    if (step === "learn") setStep("practice");
    else if (step === "practice") setStep("celebrate");
  }, [step, setStep]);

  const goBack = useCallback(() => {
    if (step === "celebrate") setStep("practice");
    else if (step === "practice") setStep("learn");
  }, [step, setStep]);

  /* ---------------- Notas ---------------- */
  const noteDirty = mission ? noteDraft.trim() !== note.trim() : false;

  const saveNote = useCallback(async () => {
    if (!mission) return false;
    setNoteSaving(true);
    try {
      const result = await saveMissionNote(mission.id, noteDraft);
      if (!mounted.current) return true;
      const saved = result.note?.content ?? "";
      setNote(saved);
      setNoteDraft(saved);
      return true;
    } catch (err) {
      if (mounted.current) setActionError(getErrorMessage(err));
      return false;
    } finally {
      if (mounted.current) setNoteSaving(false);
    }
  }, [mission, noteDraft]);

  const deleteNote = useCallback(async () => {
    if (!mission) return false;
    setNoteSaving(true);
    try {
      await deleteMissionNote(mission.id);
      if (!mounted.current) return true;
      setNote("");
      setNoteDraft("");
      return true;
    } catch (err) {
      if (mounted.current) setActionError(getErrorMessage(err));
      return false;
    } finally {
      if (mounted.current) setNoteSaving(false);
    }
  }, [mission]);

  const flushNote = useCallback(async () => {
    if (!mission) return;
    const draft = noteDraft.trim();
    if (draft === note.trim()) return;
    try {
      await saveMissionNote(mission.id, draft);
      if (mounted.current) {
        setNote(draft);
        setNoteDraft(draft);
      }
    } catch {
      /* a conclusão também tenta persistir a nota */
    }
  }, [mission, noteDraft, note]);

  /* ---------------- Conclusão ---------------- */
  const complete = useCallback(async () => {
    if (!mission) return false;
    setCompleting(true);
    setActionError(null);
    try {
      const result = await completeMission(mission.id, { notes: noteDraft.trim() || undefined });
      if (!mounted.current) return true;

      // Atualização otimista: a tela de celebração aparece imediatamente e o
      // estado local já reflete o registro confirmado pelo SQLite.
      setLoaded((current) => {
        if (!current) return current;
        return {
          mission: {
            ...current.mission,
            status: result.progress.status,
            note: result.progress.reflectionNotes ?? current.mission.note,
            userProgress: result.progress,
          },
          days: current.days.map((day) =>
            day.id === mission.id
              ? { ...day, status: result.progress.status, userProgress: result.progress }
              : day,
          ),
        };
      });
      setStep("celebrate");
      return true;
    } catch (err) {
      if (mounted.current) setActionError(getErrorMessage(err));
      return false;
    } finally {
      if (mounted.current) setCompleting(false);
    }
  }, [mission, noteDraft, setStep]);

  return {
    mission,
    days,
    lock,
    nextDay,
    loading,
    error,
    step,
    setStep,
    goNext,
    goBack,
    selectedSignId: selectedSign?.id ?? null,
    selectedSign,
    selectSign,
    practices,
    checkedItems,
    toggleCheck,
    practicedCount,
    practiceDone,
    note,
    noteDraft,
    setNoteDraft,
    noteDirty,
    noteSaving,
    saveNote,
    deleteNote,
    flushNote,
    completing,
    actionError,
    complete,
    reload,
  };
}
