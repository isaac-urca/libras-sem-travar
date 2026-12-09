import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Input, type InputProps } from "@/components/ui/input";

export interface PasswordInputProps extends Omit<InputProps, "type" | "trailing"> {
  /** Rótulo do botão quando a senha está oculta. */
  showLabel?: string;
  /** Rótulo do botão quando a senha está visível. */
  hideLabel?: string;
}

/** Campo de senha com botão de alternar visibilidade. */
export function PasswordInput({
  showLabel = "Mostrar senha",
  hideLabel = "Ocultar senha",
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-content-muted transition-colors hover:text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={visible ? hideLabel : showLabel}
          aria-pressed={visible}
          title={visible ? hideLabel : showLabel}
        >
          {visible ? (
            <EyeOff className="h-5 w-5" aria-hidden />
          ) : (
            <Eye className="h-5 w-5" aria-hidden />
          )}
        </button>
      }
    />
  );
}
