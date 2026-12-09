/**
 * useDashboard — consolida os dados do Painel Principal do aluno.
 *
 * Consulta exclusivamente a API (SQLite):
 *   GET /api/app/profile   → perfil autenticado (fullName, avatarUrl, currentDay)
 *   GET /api/app/missions  → 7 missões + progresso do aluno (status/completedAt)
 *   GET /api/app/progress  → resumo (concluídas, em andamento, dia atual)
 *   GET /api/app/saved-signs → sinais já desbloqueados (glossário rápido)
 *
 * Nada aqui recalcula identidade: o servidor resolve o usuário pelo token.
 * O hook só deriva métricas de apresentação (missão ativa, próximos dias,
 * porcentagem, saudação) e trata loading / erro / retry.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { getErrorMessage } from "@/lib/auth-api";
import {
  getMissionsWithUserProgress,
  getProfile,
  getProgressSummary,
  listSavedSigns,
} from "@/services/libras-service";
import type {
  MissionWithProgress,
  Profile,
  ProgressSummary,
  SavedSignItem,
} from "@/types/libras";

/** Situação de um dia na trilha visual do painel. */
export type JourneyStatus = "completed" | "current" | "locked";

/** Total de dias do desafio (rótulos fixos do produto). */
const DISPLAY_DAYS = 7;

export interface JourneyItem {
  mission: MissionWithProgress;
  dayNumber: number;
  /** Rótulo pronto ("Dia 01"). */
  dayLabel: string;
  status: JourneyStatus;
  /** Já teve alguma atividade registrada (in_progress ou concluída). */
  started: boolean;
  /** Rota de destino ao tocar no card. */
  href: string;
}

export interface DashboardGreeting {
  text: string;
  firstName: string;
}

export interface DashboardData {
  profile: Profile;
  missions: MissionWithProgress[];
  summary: ProgressSummary;
  savedSigns: SavedSignItem[];

  /** Total de missões publicadas (normalmente 7). */
  totalMissions: number;
  /** Missões marcadas como concluídas (`completed_at`). */
  completedCount: number;
  /** Dias distintos com pelo menos uma atividade concluída. */
  practiceDays: number;
  /** Sinais vinculados às missões concluídas. */
  masteredSigns: number;
  /** Porcentagem de conclusão do desafio (0..100). */
  completionPercent: number;
  /** Saudação dinâmica + primeiro nome. */
  greeting: DashboardGreeting;
  /** "Desafio 7 Dias • Dia X de 7". */
  journeyLabel: string;

  /** Missão ativa = primeira não concluída na ordem cronológica. */
  activeItem: JourneyItem | null;
  /** Dia atual exibido no cabeçalho (1..7). */
  currentDay: number;
  /** Nenhuma missão iniciada → estado de onboarding/boas-vindas. */
  isFirstAccess: boolean;
  /** Todas as missões concluídas. */
  isJourneyComplete: boolean;
  /** Rótulo do CTA do card hero. */
  heroCtaLabel: string;
  /** Destino do CTA do card hero (null quando não há missão). */
  heroHref: string | null;

  /** Trilha ordenada (Dia 01 → Dia 07). */
  items: JourneyItem[];
}

export interface UseDashboardResult {
  data: DashboardData | null;
  loading: boolean;
  error: string | null;
  /** Refaz todas as consultas ao SQLite. */
  reload: () => void;
}

/** Saudação conforme o horário local do aluno. */
export function getGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return "Bom dia";
  if (hour >= 12 && hour < 18) return "Boa tarde";
  return "Boa noite";
}

/** Primeiro nome (ignora espaços extras e nomes vazios). */
export function getFirstName(fullName: string | null | undefined): string {
  const normalized = (fullName ?? "").trim().replace(/\s+/g, " ");
  if (!normalized) return "Aluno(a)";
  return normalized.split(" ")[0];
}

export function formatDayLabel(dayNumber: number): string {
  return `Dia ${String(dayNumber).padStart(2, "0")}`;
}

/**
 * Rota da missão: preferimos o número do dia (1..7) porque é um identificador
 * estável e legível (`/missoes/3`). O id do SQLite fica como fallback para
 * quando a missão ainda não tem `day_number` (não deve acontecer no desafio).
 */
function missionHref(mission: MissionWithProgress): string {
  const key = mission.dayNumber > 0 ? mission.dayNumber : mission.id;
  return `/missoes/${key}`;
}

/**
 * Deriva o modelo de apresentação a partir das respostas do SQLite.
 * Exportado para testes unitários (sem dependência de React).
 */
export function buildDashboardData(input: {
  profile: Profile;
  missions: MissionWithProgress[];
  summary: ProgressSummary;
  savedSigns: SavedSignItem[];
  now?: Date;
}): DashboardData {
  const { profile, missions, summary, savedSigns } = input;
  const now = input.now ?? new Date();

  const ordered = [...missions].sort(
    (a, b) => a.dayNumber - b.dayNumber || a.orderIndex - b.orderIndex,
  );

  const totalMissions = ordered.length;
  const completed = ordered.filter((m) => m.status === "completed");
  const completedCount = completed.length;
  // Dias distintos de prática: deriva da data de conclusão (fallback para o
  // próprio dia da missão quando `completed_at` não veio do servidor).
  const practiceDays = new Set(
    completed.map((mission) =>
      mission.userProgress?.completedAt
        ? mission.userProgress.completedAt.slice(0, 10)
        : `day-${mission.dayNumber}`,
    ),
  ).size;

  // Sinais dominados: cada missão do desafio trabalha ~3 sinais (Dia 07 fecha
  // com um diálogo guiado). A base vem das missões concluídas no SQLite; os
  // sinais salvos para revisão entram como piso, garantindo que nada que o
  // aluno desbloqueou fique de fora da contagem.
  const SIGNS_PER_MISSION = 3;
  const savedMissionIds = new Set(savedSigns.map((item) => item.mission.id));
  const masteredSigns = Math.max(completed.length * SIGNS_PER_MISSION, savedMissionIds.size);

  const completionPercent =
    totalMissions === 0 ? 0 : Math.round((completedCount / totalMissions) * 100);

  const firstUndone = ordered.find((mission) => mission.status !== "completed");

  const items: JourneyItem[] = ordered.map((mission) => {
    const done = mission.status === "completed";
    const isCurrent = !done && mission.id === firstUndone?.id;
    return {
      mission,
      dayNumber: mission.dayNumber,
      dayLabel: formatDayLabel(mission.dayNumber),
      status: done ? "completed" : isCurrent ? "current" : "locked",
      started: done || mission.status === "in_progress",
      href: missionHref(mission),
    };
  });

  const activeItem = items.find((item) => item.status === "current") ?? null;
  const isJourneyComplete = totalMissions > 0 && completedCount >= totalMissions;

  // Dia exibido = dia da missão ativa (nunca "Dia 0"). Se o catálogo vier
  // vazio, cai no `currentDay` do perfil, também com piso em 1.
  const currentDay = isJourneyComplete
    ? totalMissions
    : Math.min(
        Math.max(activeItem?.dayNumber ?? summary.currentDay ?? 1, 1),
        Math.max(totalMissions, 1),
      );

  const startedAnyMission = completedCount > 0 || ordered.some((m) => m.status === "in_progress");
  const heroCtaLabel =
    completedCount === 0 && startedAnyMission
      ? "Continuar Minha 1ª Missão"
      : completedCount === 0
        ? "Começar Minha 1ª Missão"
        : isJourneyComplete
          ? "Parabéns! Revisar Todas as Missões"
          : `Continuar Missão ${String(activeItem?.dayNumber ?? currentDay).padStart(2, "0")}`;

  const heroTarget = isJourneyComplete ? (items[0] ?? null) : activeItem;

  return {
    profile,
    missions: ordered,
    summary,
    savedSigns,
    totalMissions,
    completedCount,
    practiceDays,
    masteredSigns,
    completionPercent,
    greeting: {
      text: getGreeting(now),
      firstName: getFirstName(profile.fullName),
    },
    journeyLabel: `Desafio ${DISPLAY_DAYS} Dias • Dia ${isJourneyComplete ? DISPLAY_DAYS : currentDay} de ${DISPLAY_DAYS}`,
    activeItem,
    currentDay,
    isFirstAccess: !startedAnyMission,
    isJourneyComplete,
    heroCtaLabel,
    heroHref: heroTarget ? missionHref(heroTarget.mission) : null,
    items,
  };
}

export function useDashboard(): UseDashboardResult {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const requestId = useRef(0);

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    const id = ++requestId.current;
    let cancelled = false;

    if (!user) {
      setLoading(false);
      setData(null);
      return;
    }

    setLoading(true);
    setError(null);

    async function load() {
      try {
        const [profile, missions, summary, savedSigns] = await Promise.all([
          getProfile(),
          getMissionsWithUserProgress(),
          getProgressSummary(),
          // Sinais salvos são opcionais para o painel: uma falha aqui não deve
          // derrubar a tela inteira.
          listSavedSigns().catch(() => [] as SavedSignItem[]),
        ]);

        if (cancelled || id !== requestId.current) return;
        setData(buildDashboardData({ profile, missions, summary, savedSigns }));
      } catch (err) {
        if (cancelled || id !== requestId.current) return;
        setError(getErrorMessage(err));
        setData(null);
      } finally {
        if (!cancelled && id === requestId.current) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [user, reloadKey]);

  return useMemo(
    () => ({ data, loading, error, reload }),
    [data, loading, error, reload],
  );
}
