import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, KeyRound, MailCheck } from "lucide-react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/google-icon";
import { getErrorMessage, useAuth } from "@/contexts/auth-context";
import { validateEmail } from "@/lib/validation";

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);

    const emailError = validateEmail(email);
    setError(emailError);
    if (emailError) return;

    setSubmitting(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Recuperar acesso"
      subtitle="Informe o e-mail cadastrado para receber as instruções de redefinição de senha."
      icon={<KeyRound aria-hidden />}
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-content-muted underline-offset-4 hover:text-content hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Voltar ao login
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-4 animate-fade-up">
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-success/30 bg-success-subtle px-4 py-3.5 dark:bg-emerald-500/10"
          >
            <MailCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden
            />
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                Link enviado!
              </p>
              <p className="text-[13px] text-emerald-800/90 dark:text-emerald-200/90">
                Se <strong className="font-semibold">{email.trim()}</strong> estiver
                cadastrado, você receberá as instruções de redefinição em instantes.
                Confira também a caixa de spam.
              </p>
            </div>
          </div>

          <Button fullWidth size="lg" variant="outline" onClick={() => setSent(false)}>
            Usar outro e-mail
          </Button>

          <Button fullWidth size="lg" onClick={() => navigate("/login")}>
            Voltar ao login
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError ? (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300"
            >
              {formError}
            </div>
          ) : null}

          <Input
            label="E-mail"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="voce@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
            disabled={submitting}
          />

          <Button type="submit" fullWidth size="lg" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner className="h-5 w-5" />
                Enviando…
              </>
            ) : (
              "Enviar link de recuperação"
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
