import { Hand, LayoutDashboard, LogOut, Moon, Sun } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { useTheme } from "@/contexts/theme-context";
import { useMyProfile } from "@/hooks/use-my-profile";
import { JOURNEY_PROGRESS } from "@/data/missions";

export function TopBar() {
  const { theme, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const { profile } = useMyProfile();
  const isDark = theme === "dark";
  const isAdmin = profile?.role === "admin";

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md pt-safe">
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Libras Sem Travar — ir para o início"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
            <Hand className="h-5 w-5" aria-hidden />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-extrabold text-content">
              Libras Sem Travar
            </span>
            <span className="text-[11px] font-medium text-content-muted">
              Desafio 7 Dias
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-1.5">
          {isAdmin ? (
            <Link
              to="/admin"
              className="hidden min-h-touch items-center gap-1.5 rounded-xl bg-primary-light px-2.5 text-[12px] font-bold text-primary-dark transition-colors hover:bg-primary-light/70 dark:bg-primary/20 dark:text-primary sm:inline-flex"
              aria-label="Abrir Painel Administrativo"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden />
              Painel Admin
            </Link>
          ) : null}
          {isAdmin ? (
            <Link
              to="/admin"
              className="flex h-touch w-touch items-center justify-center rounded-xl bg-primary-light text-primary-dark hover:bg-primary-light/70 dark:bg-primary/20 dark:text-primary sm:hidden"
              aria-label="Abrir Painel Administrativo"
            >
              <LayoutDashboard className="h-5 w-5" aria-hidden />
            </Link>
          ) : null}
          <Badge
            variant="accent"
            className="inline-flex"
            aria-label={`Sequência de ${JOURNEY_PROGRESS.currentStreak} dia`}
          >
            🔥 {JOURNEY_PROGRESS.currentStreak}d
          </Badge>
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleTheme}
            className="h-touch w-touch px-0"
            aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
            title={isDark ? "Tema claro" : "Tema escuro"}
          >
            {isDark ? (
              <Sun className="h-5 w-5" aria-hidden />
            ) : (
              <Moon className="h-5 w-5" aria-hidden />
            )}
          </Button>
          {user && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void signOut()}
              className="h-touch w-touch px-0"
              aria-label="Sair da conta"
              title="Encerrar sessão"
            >
              <LogOut className="h-5 w-5" aria-hidden />
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
