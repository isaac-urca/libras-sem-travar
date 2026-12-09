import { Navigate, Outlet, useLocation } from "react-router-dom";
import { LoadingScreen } from "@/components/layout/loading-screen";
import { useAuth } from "@/contexts/auth-context";

/**
 * Protege as rotas privadas do app.
 *
 * - Sessão carregando → splash (evita piscar telas não autorizadas).
 * - Sem usuário → redireciona para /login guardando a origem em state.from
 *   para retornar após o login.
 * - Usuário autenticado em /login ou /cadastro → redireciona para /.
 */
export function ProtectedRoute({ children }: { children?: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingScreen />;

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return children ? <>{children}</> : <Outlet />;
}

/**
 * Rotas públicas de autenticação: se já estiver logado, manda para o início.
 */
export function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingScreen />;
  if (user) {
    const redirectTo =
      (location.state as { from?: string } | null)?.from ?? "/";
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
}
