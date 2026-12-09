import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthDivider, GoogleIcon, Spinner } from "@/components/ui/google-icon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { getErrorMessage, useAuth } from "@/contexts/auth-context";
import { useToast } from "@/contexts/toast-context";
import { validateEmail, validateRequired, type FieldErrors } from "@/lib/validation";

type Fields = "email" | "password";

export function LoginPage() {
  const { signIn, signInWithGoogle } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<FieldErrors<Fields>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  function validate(): boolean {
    const next: FieldErrors<Fields> = {
      email: validateEmail(email),
      password: validateRequired(password, "sua senha"),
    };
    setErrors(next);
    return !next.email && !next.password;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await signIn({ email: email.trim(), password, remember });
      toast.success("Bem-vindo de volta! Continue sua jornada.");
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setFormError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      toast.success("Login realizado com o Google!");
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setGoogleLoading(false);
    }
  }

  const busy = submitting || googleLoading;

  return (
    <AuthLayout
      title="Bem-vindo de volta"
      subtitle="Acesse para continuar sua jornada de LIBRAS sem travar"
      icon={<LogIn aria-hidden />}
      footer={
        <p className="text-guidance text-content-muted">
          Ainda não tem uma conta?{" "}
          <Link
            to="/cadastro"
            className="font-semibold text-primary-dark underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-primary"
          >
            Comece agora
          </Link>
        </p>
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

        <Input
          label="E-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="voce@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          disabled={busy}
        />

        <PasswordInput
          label="Senha"
          autoComplete="current-password"
          placeholder="Sua senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          disabled={busy}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Checkbox
            label="Lembrar de mim"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            disabled={busy}
          />
          <Link
            to="/recuperar-senha"
            className="text-sm font-semibold text-primary-dark underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-primary"
          >
            Esqueceu sua senha?
          </Link>
        </div>

        <Button type="submit" fullWidth size="lg" disabled={busy}>
          {submitting ? (
            <>
              <Spinner className="h-5 w-5" />
              Entrando…
            </>
          ) : (
            "Entrar na minha conta"
          )}
        </Button>

        <AuthDivider label="ou continue com" />

        <Button
          type="button"
          variant="outline"
          fullWidth
          size="lg"
          onClick={handleGoogle}
          disabled={busy}
          leftIcon={<GoogleIcon className="h-5 w-5" />}
        >
          {googleLoading ? "Conectando ao Google…" : "Continuar com Google"}
        </Button>
      </form>
    </AuthLayout>
  );
}
