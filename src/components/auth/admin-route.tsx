import { useEffect, useRef } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/contexts/toast-context";
import { useMyProfile } from "@/hooks/use-my-profile";
import { Skeleton } from "@/components/ui/skeleton";

/** Esqueleto exibido enquanto o perfil (e o papel) carrega. */
export function AdminLoadingSkeleton() {
  return (
    <div className="flex min-h-screen bg-surface" aria-busy="true" aria-live="polite">
      <aside className="hidden w-60 shrink-0 border-r border-line bg-surface-card p-4 lg:block">
        <Skeleton className="h-10 w-full" />
        <div className="mt-6 space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-full" />
          ))}
        </div>
      </aside>
      <div className="flex-1 p-4 sm:p-6">
        <Skeleton className="h-14 w-full" />
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="mt-5 h-64 w-full rounded-2xl" />
        <span className="sr-only">Carregando painel administrativo…</span>
      </div>
    </div>
  );
}

/**
 * Guarda das rotas /admin/*.
 *
 * - Sessão/perfil carregando → esqueleto administrativo.
 * - Não autenticado → /login (guardando destino).
 * - Autenticado sem `role === 'admin'` → /dashboard + toast de aviso.
 */
export function AdminRoute({ children }: { children?: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { profile, loading: profileLoading } = useMyProfile();
  const location = useLocation();
  const toast = useToast();
  const warned = useRef(false);

  const isAdmin = profile?.role === "admin";
  const checking = loading || (Boolean(user) && profileLoading && !profile);

  useEffect(() => {
    if (!user || checking || isAdmin) return;
    if (warned.current) return;
    warned.current = true;
    toast.error("Acesso negado: área restrita a administradores.");
  }, [user, checking, isAdmin, toast]);

  if (checking) return <AdminLoadingSkeleton />;

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  return children ? <>{children}</> : <Outlet />;
}
