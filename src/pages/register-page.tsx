import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthDivider, GoogleIcon, Spinner } from "@/components/ui/google-icon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { PasswordStrength } from "@/components/ui/password-strength";
import { getErrorMessage, useAuth } from "@/contexts/auth-context";
import { useToast } from "@/contexts/toast-context";
import {
  validateEmail,
  validateNewPassword,
  validatePasswordMatch,
  validateRequired,
  type FieldErrors,
} from "@/lib/validation";

type Fields = "name" | "email" | "password" | "confirmation" | "terms";

export function RegisterPage() {
  const { signUp, signInWithGoogle } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<FieldErrors<Fields>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  function validate(): boolean {
    const next: FieldErrors<Fields> = {
      name: validateRequired(name, "seu nome completo"),
      email: validateEmail(email),
      password: validateNewPassword(password),
      confirmation: validatePasswordMatch(password, confirmation),
      terms: terms ? undefined : "Aceite os Termos de Uso para continuar.",
    };
    setErrors(next);
    return !Object.values(next).some(Boolean);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await signUp({ fullName: name.trim(), email: email.trim(), password });
      toast.success("Conta criada com sucesso! Comece seu desafio de 7 dias.");
      navigate("/", { replace: true });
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
      toast.success("Conta criada com sucesso! Comece seu desafio de 7 dias.");
      navigate("/", { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setGoogleLoading(false);
    }
  }

  const busy = submitting || googleLoading;

  return (
    <AuthLayout
      title="Crie sua conta"
      subtitle="Comece seu desafio de 7 dias para destravar seus primeiros sinais"
      icon={<UserPlus aria-hidden />}
      footer={
        <p className="text-guidance text-content-muted">
          Já tem uma conta?{" "}
          <Link
            to="/login"
            className="font-semibold text-primary-dark underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-primary"
          >
            Faça login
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
          label="Nome completo"
          autoComplete="name"
          placeholder="Seu nome"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          disabled={busy}
        />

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

        <div className="space-y-2">
          <PasswordInput
            label="Senha"
            autoComplete="new-password"
            placeholder="Crie uma senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            disabled={busy}
          />
          <PasswordStrength password={password} />
        </div>

        <PasswordInput
          label="Confirmação de senha"
          autoComplete="new-password"
          placeholder="Repita a senha"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          error={errors.confirmation}
          disabled={busy}
          hint={
            confirmation && password === confirmation ? "Senhas coincidem ✓" : undefined
          }
        />

        <Checkbox
          checked={terms}
          onChange={(e) => {
            setTerms(e.target.checked);
            if (e.target.checked) setErrors((prev) => ({ ...prev, terms: undefined }));
          }}
          disabled={busy}
          error={errors.terms}
          label={
            <>
              Li e concordo com os{" "}
              <span className="font-semibold text-content">Termos de Uso</span> e a{" "}
              <span className="font-semibold text-content">Política de Privacidade</span>.
            </>
          }
        />

        <Button type="submit" fullWidth size="lg" disabled={busy}>
          {submitting ? (
            <>
              <Spinner className="h-5 w-5" />
              Criando conta…
            </>
          ) : (
            "Criar conta e começar"
          )}
        </Button>

        <AuthDivider label="ou cadastre-se com" />

        <Button
          type="button"
          variant="outline"
          fullWidth
          size="lg"
          onClick={handleGoogle}
          disabled={busy}
          leftIcon={<GoogleIcon className="h-5 w-5" />}
        >
          {googleLoading ? "Conectando ao Google…" : "Cadastro rápido com Google"}
        </Button>
      </form>
    </AuthLayout>
  );
}
