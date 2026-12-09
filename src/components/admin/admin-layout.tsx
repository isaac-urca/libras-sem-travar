import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  Bot,
  Hand,
  Menu,
  MessageSquare,
  Moon,
  PanelsTopLeft,
  Sun,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";
import { useTheme } from "@/contexts/theme-context";
import { useMyProfile } from "@/hooks/use-my-profile";

const NAV_ITEMS: { to: string; label: string; icon: typeof BarChart3; end?: boolean }[] = [
  { to: "/admin", label: "Visão Geral", icon: BarChart3, end: true },
  { to: "/admin/usuarios", label: "Alunos e Usuários", icon: Users },
  { to: "/admin/conteudo", label: "Gestão Pedagógica", icon: Hand },
  { to: "/admin/ia-logs", label: "Logs e Consumo de IA", icon: Bot },
  { to: "/admin/suporte", label: "Suporte e Feedbacks", icon: MessageSquare },
];

function navLinkClass({ isActive }: { isActive: boolean }) {
  return cn(
    "flex min-h-touch items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
    isActive
      ? "bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary"
      : "text-content-muted hover:bg-surface-muted hover:text-content",
  );
}

function Brand() {
  return (
    <Link
      to="/admin"
      className="flex items-center gap-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
        <Hand className="h-5 w-5" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-sm font-extrabold text-content">
          Libras Sem Travar
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-wide text-accent-hover">
          [Admin]
        </span>
      </span>
    </Link>
  );
}

export function AdminLayout() {
  const { user } = useAuth();
  const { profile } = useMyProfile();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isDark = theme === "dark";

  // Fecha o drawer ao navegar.
  useEffect(() => setDrawerOpen(false), [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = overflow;
    };
  }, [drawerOpen]);

  const adminName = profile?.fullName || user?.name || "Administrador";
  const initial = (adminName.trim().charAt(0) || "A").toUpperCase();

  const nav = (compact = false) => (
    <nav aria-label="Navegação administrativa" className="space-y-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={navLinkClass}
          onClick={() => setDrawerOpen(false)}
        >
          <Icon className="h-5 w-5 shrink-0" aria-hidden />
          <span className="truncate">{compact ? label : label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-surface text-content">
      {/* Sidebar desktop (retrátil no breakpoint lg) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-surface-card px-3 py-4 lg:flex">
        <div className="px-1">
          <Brand />
        </div>
        <div className="mt-6 flex-1 overflow-y-auto">{nav()}</div>
        <Link
          to="/"
          className="mt-3 flex min-h-touch items-center gap-3 rounded-xl border border-line px-3 text-sm font-semibold text-content transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
          Voltar ao App do Aluno
        </Link>
      </aside>

      {/* Drawer mobile */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="presentation">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu administrativo"
            className="absolute inset-y-0 left-0 flex w-[84%] max-w-xs flex-col border-r border-line bg-surface-card p-4 shadow-xl animate-fade-up"
          >
            <div className="flex items-center justify-between gap-2">
              <Brand />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-touch w-touch items-center justify-center rounded-xl text-content-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label="Fechar menu"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="mt-6 flex-1 overflow-y-auto">{nav(true)}</div>
            <Link
              to="/"
              className="mt-3 flex min-h-touch items-center gap-3 rounded-xl border border-line px-3 text-sm font-semibold text-content hover:bg-surface-muted"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden />
              Voltar ao App do Aluno
            </Link>
          </div>
        </div>
      ) : null}

      {/* Conteúdo */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex h-touch w-touch items-center justify-center rounded-xl text-content hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
                aria-label="Abrir menu administrativo"
              >
                <Menu className="h-5 w-5" aria-hidden />
              </button>
              <div className="hidden min-w-0 lg:block">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-content-muted">
                  <PanelsTopLeft className="h-3.5 w-3.5" aria-hidden /> Painel Administrativo
                </p>
              </div>
              <div className="min-w-0 lg:hidden">
                <Brand />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-touch w-touch items-center justify-center rounded-xl text-content-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
                title={isDark ? "Tema claro" : "Tema escuro"}
              >
                {isDark ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
              </button>
              <Link
                to="/"
                className="hidden min-h-touch items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold text-content transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:inline-flex"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                App do Aluno
              </Link>
              <div className="flex items-center gap-2 rounded-full border border-line bg-surface-card py-1 pl-1 pr-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-primary-dark dark:bg-primary/20 dark:text-primary">
                  {initial}
                </span>
                <span className="hidden min-w-0 max-w-[10rem] flex-col leading-tight sm:flex">
                  <span className="truncate text-[12px] font-semibold text-content">{adminName}</span>
                  <span className="text-[10px] uppercase tracking-wide text-content-muted">Administrador</span>
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-3 pb-24 pt-4 sm:px-5 sm:pb-8">
          <Outlet />
        </main>

        {/* Barra inferior mobile com os 5 módulos */}
        <nav
          aria-label="Módulos administrativos"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface-card/95 backdrop-blur-md lg:hidden"
        >
          <ul className="grid grid-cols-5 px-1 py-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      "flex min-h-touch flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1 text-[10px] font-semibold transition-colors",
                      isActive
                        ? "text-primary-dark dark:text-primary"
                        : "text-content-muted hover:text-content",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          "flex h-7 w-10 items-center justify-center rounded-full",
                          isActive ? "bg-primary-light dark:bg-primary/20" : "",
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="truncate">{label.split(" ")[0]}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
