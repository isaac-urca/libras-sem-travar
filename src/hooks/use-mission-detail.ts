/**
 * useMissionDetail — carrega a missão aberta (`/missoes/:day`) direto do
 * SQLite e expõe as ações de iniciar/concluir.
 *
 * A rota aceita o número do dia (1..7). O id real da missão vem do servidor,
 * então nenhum identificador é inventado no cliente.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/auth-api";
import {
  completeMission,
  getMissionsWithUserProgress,
} from "@/services/libras-service";
import type { MissionWithProgress } from "@/types/libras";

export interface UseMissionDetailResult {
  mission: MissionWithProgress | null;
  loading: boolean;
  error: string | null;
  /** Texto de erro da ação de concluir (não desmonta a tela). */
  actionError: string | null;
  submitting: boolean;
  complete: () => Promise<void>;
  reload: () => void;
}

export function useMissionDetail(dayParam: string | undefined): UseMissionDetailResult {
  const day = Number(dayParam);
  const validDay = Number.isInteger(day) && day >= 1;

  const [mission, setMission] = useState<MissionWithProgress | null>(null);
  const [loading, setLoading] = useState(validDay);
  const [error, setError] = useState<string | null>(validDay ? null : "Missão não encontrada.");
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!validDay) {
      setMission(null);
      setLoading(false);
      setError("Missão não encontrada.");
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const missions = await getMissionsWithUserProgress();
        if (cancelled || !mounted.current) return;
        const found = missions.find((item) => item.dayNumber === day) ?? null;
        setMission(found);
        setError(found ? null : "Não encontramos essa missão na jornada.");
      } catch (err) {
        if (cancelled || !mounted.current) return;
        setMission(null);
        setError(getErrorMessage(err));
      } finally {
        if (!cancelled && mounted.current) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [day, validDay, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  const complete = useCallback(async () => {
    if (!mission) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const result = await completeMission(mission.id);
      if (!mounted.current) return;
      // O servidor devolve o registro de `user_mission_progress` atualizado.
      setMission((current) =>
        current
          ? { ...current, status: result.progress.status, userProgress: result.progress }
          : current,
      );
    } catch (err) {
      if (mounted.current) setActionError(getErrorMessage(err));
    } finally {
      if (mounted.current) setSubmitting(false);
    }
  }, [mission]);

  return { mission, loading, error, actionError, submitting, complete, reload };
}
