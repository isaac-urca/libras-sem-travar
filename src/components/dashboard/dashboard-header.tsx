import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, LogOut, User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/contexts/toast-context";
import { cn } from "@/lib/utils";

export interface DashboardHeaderProps {
  /** "Bom dia" / "Boa tarde" / "Boa noite". */
  greeting: string;
  firstName: string;
  /** Ex.: "Desafio 7 Dias • Dia 2 de 7". */
  journeyLabel: string;
  fullName: string;
  avatarUrl: string | null;
  /** Data usada no título completo (por extenso). */
  longDate: string;
}

/**
 * Cabeçalho do aluno: saudação dinâmica, badge da jornada e avatar com menu
 * rápido (Perfil / Sair). O menu fecha ao clicar fora, com Esc ou ao navegar.
 */
export function DashboardHeader({
  greeting,
  firstName,
  journeyLabel,
  fullName,
  avatarUrl,
  longDate,
}: DashboardHeaderProps) {
  const { signOut } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const initial = (fullName.trim().charAt(0) || "A").toUpperCase();

  useEffect(() => {
    if (!open) return;

    function handlePointer(event: MouseEvent | TouchEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("touchstart", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("touchstart", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      toast.success("Sessão encerrada");
      navigate("/login", { replace: true });
    } catch {
      toast.error("Não foi possível sair agora. Tente novamente.");
    } finally {
      setSigningOut(false);
      setOpen(false);
    }
  }

  return (
    <header className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-label uppercase text-content-muted">{longDate}</p>
        <h1 id="dashboard-greeting" className="mt-1 truncate text-mission text-content">
          {greeting}, <span className="text-primary-dark dark:text-primary">{firstName}</span>!
        </h1>
        <Badge variant="default" className="mt-2" aria-label={journeyLabel}>
          {journeyLabel}
        </Badge>
      </div>

      <div ref={containerRef} className="relative shrink-0">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          aria-label="Abrir menu do perfil"
          className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-primary/40 bg-primary-light text-base font-bold text-primary-dark transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface dark:bg-primary/20 dark:text-primary"
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt=""
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span aria-hidden>{initial}</span>
          )}
          <ChevronDown
            className={cn(
              "absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-surface-card p-0.5 text-content-muted shadow-sm transition-transform",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </button>

        {open ? (
          <div
            id={menuId}
            role="menu"
            aria-labelledby="dashboard-greeting"
            className="absolute right-0 top-full z-40 mt-2 w-52 overflow-hidden rounded-2xl border border-line bg-surface-card shadow-lg animate-fade-up"
          >
            <div className="border-b border-line px-3 py-2">
              <p className="truncate text-[12px] font-semibold text-content">{fullName}</p>
              <p className="text-[11px] text-content-muted">Aluno do Desafio</p>
            </div>
            <Link
              to="/perfil"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex min-h-touch items-center gap-2.5 px-3 text-guidance font-medium text-content transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
            >
              <User className="h-5 w-5 text-content-muted" aria-hidden />
              Meu perfil
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className="flex min-h-touch w-full items-center gap-2.5 border-t border-line px-3 text-left text-guidance font-medium text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary disabled:opacity-60 dark:text-red-400 dark:hover:bg-red-500/10"
            >
              <LogOut className="h-5 w-5" aria-hidden />
              {signingOut ? "Saindo…" : "Sair da conta"}
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
