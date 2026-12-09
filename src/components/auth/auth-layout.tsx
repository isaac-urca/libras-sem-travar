import { Hand } from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Moldura mobile-first das telas de autenticação:
 * mesma largura máxima do app shell, marca no topo e card centralizado.
 */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  icon,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen justify-center bg-surface">
      <div className="flex min-h-screen w-full max-w-md flex-col border-x border-line bg-surface px-4 pb-8 pt-safe shadow-shell">
        <header className="flex flex-col items-center gap-3 pb-6 pt-8 text-center animate-fade-up">
          <Link
            to="/login"
            className="flex items-center gap-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            aria-label="Libras Sem Travar — ir para o login"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white shadow-sm">
              <Hand className="h-6 w-6" aria-hidden />
            </span>
            <span className="flex flex-col text-left leading-tight">
              <span className="text-sm font-extrabold text-content">Libras Sem Travar</span>
              <span className="text-[11px] font-medium text-content-muted">Desafio 7 Dias</span>
            </span>
          </Link>

          <div className="space-y-1.5">
            {icon ? (
              <div className="mx-auto mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary [&>svg]:h-6 [&>svg]:w-6">
                {icon}
              </div>
            ) : null}
            <h1 className="text-balance text-xl font-extrabold text-content">{title}</h1>
            {subtitle ? (
              <p className="mx-auto max-w-[36ch] text-guidance text-content-muted">{subtitle}</p>
            ) : null}
          </div>
        </header>

        <main className={cn("flex-1")}>
          <Card className="animate-fade-up p-5 sm:p-6">{children}</Card>
        </main>

        {footer ? <div className="pt-6 text-center">{footer}</div> : null}
      </div>
    </div>
  );
}
