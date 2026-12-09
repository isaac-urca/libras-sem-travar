/**
 * Validações de formulário compartilhadas entre login/cadastro/recuperação.
 * Roda no cliente antes de qualquer requisição ao servidor.
 */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MIN_PASSWORD_LENGTH = 6;

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Informe seu e-mail.";
  if (!EMAIL_RE.test(trimmed)) return "Digite um e-mail válido (ex.: nome@email.com).";
  return undefined;
}

export function validateRequired(value: string, label: string): string | undefined {
  return value.trim() ? undefined : `Informe ${label}.`;
}

export function validateNewPassword(value: string): string | undefined {
  if (!value) return "Crie uma senha.";
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  return undefined;
}

export function validatePasswordMatch(password: string, confirmation: string): string | undefined {
  if (!confirmation) return "Confirme sua senha.";
  if (password !== confirmation) return "As senhas não coincidem.";
  return undefined;
}

export type PasswordStrength = {
  score: 0 | 1 | 2 | 3;
  label: "Muito fraca" | "Fraca" | "Boa" | "Forte";
  tone: "danger" | "warning" | "success";
};

/** Indicador visual de força (comprimento + variedade de caracteres). */
export function getPasswordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: "Muito fraca", tone: "danger" };

  let points = 0;
  if (password.length >= MIN_PASSWORD_LENGTH) points += 1;
  if (password.length >= 10) points += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) points += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) points += 1;

  if (points <= 1) return { score: 1, label: "Fraca", tone: "danger" };
  if (points === 2) return { score: 2, label: "Boa", tone: "warning" };
  return { score: 3, label: "Forte", tone: "success" };
}
