/**
 * useReview — catálogo de revisão rápida de sinais (missões concluídas).
 *
 * Consulta exclusivamente o SQLite (`GET /api/app/review`) e deriva, no
 * cliente, os filtros de apresentação (busca textual, dia e categoria).
 * Nada de conteúdo estático: se o aluno não concluiu nenhuma missão, o
 * catálogo vem vazio e a tela mostra o estado vazio educativo.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/auth-api";
import { getReviewCatalog } from "@/services/libras-service";
import type { ReviewCatalog, ReviewSign } from "@/types/libras";

/** Remove acentos e caixa para comparar textos ("Olá" ~ "ola"). */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export interface ReviewFilters {
  query: string;
  day: number | "all";
  category: string | "all";
}

/** Aplica busca + filtros (exportado para testes). */
export function filterReviewSigns(signs: ReviewSign[], filters: ReviewFilters): ReviewSign[] {
  const q = normalizeText(filters.query.trim());

  return signs.filter((sign) => {
    if (filters.day !== "all" && sign.mission.dayNumber !== filters.day) return false;
    if (filters.category !== "all" && sign.category !== filters.category) return false;
    if (!q) return true;
    const haystack = normalizeText(
      [sign.name, sign.category, sign.keywords, sign.mission.title, sign.executionTips].join(" "),
    );
    return haystack.includes(q);
  });
}

export interface UseReviewResult {
  catalog: ReviewCatalog | null;
  filtered: ReviewSign[];
  filters: ReviewFilters;
  setQuery: (value: string) => void;
  setDay: (value: number | "all") => void;
  setCategory: (value: string | "all") => void;
  clearFilters: () => void;
  hasFilters: boolean;
  isEmptyCatalog: boolean;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

const INITIAL_FILTERS: ReviewFilters = { query: "", day: "all", category: "all" };

export function useReview(): UseReviewResult {
  const [catalog, setCatalog] = useState<ReviewCatalog | null>(null);
  const [filters, setFilters] = useState<ReviewFilters>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const data = await getReviewCatalog();
        if (cancelled || !mounted.current) return;
        setCatalog(data);
      } catch (err) {
        if (cancelled || !mounted.current) return;
        setError(getErrorMessage(err));
      } finally {
        if (!cancelled && mounted.current) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const filtered = useMemo(
    () => (catalog ? filterReviewSigns(catalog.signs, filters) : []),
    [catalog, filters],
  );

  const setQuery = useCallback((query: string) => {
    setFilters((current) => ({ ...current, query }));
  }, []);
  const setDay = useCallback((day: number | "all") => {
    setFilters((current) => ({ ...current, day }));
  }, []);
  const setCategory = useCallback((category: string | "all") => {
    setFilters((current) => ({ ...current, category }));
  }, []);
  const clearFilters = useCallback(() => setFilters(INITIAL_FILTERS), []);
  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  const hasFilters =
    filters.query.trim() !== "" || filters.day !== "all" || filters.category !== "all";

  return {
    catalog,
    filtered,
    filters,
    setQuery,
    setDay,
    setCategory,
    clearFilters,
    hasFilters,
    isEmptyCatalog: catalog !== null && catalog.signs.length === 0,
    loading,
    error,
    reload,
  };
}
