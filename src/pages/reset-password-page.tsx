import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { KeyRound, ShieldCheck } from "lucide-react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { PasswordStrength } from "@/components/ui/password-strength";
import { Spinner } from "@/components/ui/google-icon";
import { EmptyState } from "@/components/ui/empty-state";
import { getErrorMessage, useAuth } from "@/contexts/auth-context";
import { useToast } from "@/contexts/toast-context";
import {
  validateNewPassword,
  validatePasswordMatch,
  type FieldErrors,
} from "@/lib/validation";

type Fields = "password" | "confirmation";

/**
 * Recebe o token de recuperação via query string (?token=...) gerada pelo
 * backend SQLite e permite definir uma nova senha.
 */
export function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<FieldErrors<Fields>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Link sem token: mostramos um estado explicativo (link inválido).
  if (!token) {
    return (
      <AuthLayout
        title="Redefinir senha"
        subtitle="Você precisa de um link válido de recuperação para redefinir sua senha."
        icon={<KeyRound aria-hidden />}
      >
        <EmptyState
          icon={<ShieldCheck />}
          title="Link inválido ou expirado"
          description="Solicite um novo e-mail de recuperação para continuar."
          action={
            <Button onClick={() => navigate("/recuperar-senha")}>
              Solicitar novo link
            </Button>
          }
        />
      </AuthLayout>
    );
  }

  function validate(): boolean {
    const next: FieldErrors<Fields> = {
      password: validateNewPassword(password),
      confirmation: validatePasswordMatch(password, confirmation),
    };
    setErrors(next);
    return !next.password && !next.confirmation;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await resetPassword(token, password);
      toast.success("Senha atualizada! Entre com sua nova senha.");
      navigate("/login", { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Defina uma nova senha"
      subtitle="Escolha uma senha segura para voltar a acessar sua conta."
      icon={<KeyRound aria-hidden />}
      footer={
        <Link
          to="/login"
          className="text-sm font-semibold text-content-muted underline-offset-4 hover:text-content hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Voltar ao login
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300"
          >
            {formError}
          </div>
        ) : null}

        <div className="space-y-2">
          <PasswordInput
            label="Nova senha"
            autoComplete="new-password"
            placeholder="Digite a nova senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            disabled={submitting}
          />
          <PasswordStrength password={password} />
        </div>

        <PasswordInput
          label="Confirmação de nova senha"
          autoComplete="new-password"
          placeholder="Repita a nova senha"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          error={errors.confirmation}
          disabled={submitting}
          hint={confirmation && password === confirmation ? "Senhas coincidem ✓" : undefined}
        />

        <Button type="submit" fullWidth size="lg" disabled={submitting}>
          {submitting ? (
            <>
              <Spinner className="h-5 w-5" />
              Salvando…
            </>
          ) : (
            "Salvar nova senha"
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
