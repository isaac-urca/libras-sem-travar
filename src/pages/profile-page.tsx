import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight,
  CircleHelp,
  FileText,
  Info,
  Loader2,
  LogOut,
  Mail,
  Moon,
  Pencil,
  Sun,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SupportDialog } from "@/components/support/support-dialog";
import { useAuth } from "@/contexts/auth-context";
import { useTheme } from "@/contexts/theme-context";
import { useToast } from "@/contexts/toast-context";

export function ProfilePage() {
  const { theme, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const isDark = theme === "dark";
  const [signingOut, setSigningOut] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const displayName = user?.name?.trim() || "Aluno(a) do Desafio";
  const initial = (user?.name?.trim()?.charAt(0) || "A").toUpperCase();

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      toast.success("Sessão encerrada");
      navigate("/login", { replace: true });
    } finally {
      setSigningOut(false);
    }
  }

  const links = [
    {
      label: "Suporte",
      icon: CircleHelp,
      hint: "Fale com a equipe",
      onClick: () => setSupportOpen(true),
    },
    { label: "Sobre o Método", icon: Info, hint: "Como funciona o desafio" },
    { label: "Termos de Uso", icon: FileText, hint: "Políticas e privacidade" },
  ];

  return (
    <div className="space-y-5 animate-fade-up">
      <header>
        <h1 className="text-mission text-content">Perfil</h1>
        <p className="mt-1 text-guidance text-content-muted">
          Suas informações e configurações.
        </p>
      </header>

      {/* Card do aluno */}
      <Card className="flex items-center gap-3">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-light text-lg font-bold text-primary-dark dark:bg-primary/20 dark:text-primary">
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt=""
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span aria-hidden>{initial}</span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-signal text-content">{displayName}</p>
          <p className="truncate text-guidance text-content-muted">
            {user?.email ?? "aluno@exemplo.com"}
          </p>
          <Badge variant="accent" className="mt-1.5">
            {user?.provider === "google" ? "Conta Google" : "Plano Gratuito"}
          </Badge>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-touch px-0"
          aria-label="Editar perfil"
          title="Editar perfil"
        >
          <Pencil className="h-5 w-5" aria-hidden />
        </Button>
      </Card>

      {/* Aparência */}
      <Card>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {isDark ? (
              <Moon className="h-5 w-5 text-primary-dark dark:text-primary" aria-hidden />
            ) : (
              <Sun className="h-5 w-5 text-accent-hover" aria-hidden />
            )}
            <div>
              <p className="text-sm font-semibold text-content">Aparência</p>
              <p className="text-[12px] text-content-muted">
                {isDark ? "Tema escuro ativo" : "Tema claro ativo"}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={toggleTheme}>
            Alternar
          </Button>
        </div>
      </Card>

      {/* Links institucionais */}
      <section aria-labelledby="institutional-title" className="space-y-2">
        <h2 id="institutional-title" className="text-label uppercase text-content-muted">
          Institucional
        </h2>
        <Card noPadding className="divide-y divide-line overflow-hidden">
          {links.map(({ label, icon: Icon, hint, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className="flex min-h-touch w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Icon className="h-5 w-5 shrink-0 text-content-muted" aria-hidden />
              <span className="flex-1">
                <span className="block text-sm font-semibold text-content">{label}</span>
                <span className="block text-[12px] text-content-muted">{hint}</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-content-muted" aria-hidden />
            </button>
          ))}
          <div className="flex min-h-touch items-center gap-3 px-4 py-3">
            <Mail className="h-5 w-5 shrink-0 text-content-muted" aria-hidden />
            <span className="flex-1">
              <span className="block text-sm font-semibold text-content">Contato</span>
              <span className="block text-[12px] text-content-muted">oi@librassemtravar.app</span>
            </span>
          </div>
        </Card>
      </section>

      <Button
        variant="outline"
        fullWidth
        leftIcon={
          signingOut ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
          ) : (
            <LogOut aria-hidden />
          )
        }
        className="text-red-600 dark:text-red-400"
        onClick={handleSignOut}
        disabled={signingOut}
      >
        {signingOut ? "Saindo…" : "Sair da conta"}
      </Button>

      <p className="pb-2 text-center text-[11px] text-content-muted">
        Libras Sem Travar · Desafio 7 Dias · v0.1.0
      </p>

      <SupportDialog open={supportOpen} onClose={() => setSupportOpen(false)} />
    </div>
  );
}
