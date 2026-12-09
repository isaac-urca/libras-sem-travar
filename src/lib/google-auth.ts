/**
 * Login com Google (OAuth via Google Identity Services).
 *
 * Carrega o script oficial do Google sob demanda e recebe o `credential`
 * (ID token JWT) que é validado no backend SQLite. Se `VITE_GOOGLE_CLIENT_ID`
 * não estiver configurado, cai num modo de demonstração local (apenas em DEV)
 * para permitir testar o fluxo completo de sessão sem credenciais OAuth.
 */

const GOOGLE_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

export const googleClientId: string | undefined = import.meta.env.VITE_GOOGLE_CLIENT_ID;

type CredentialResponse = { credential?: string };

interface GoogleAccounts {
  accounts: {
    id: {
      initialize: (config: {
        client_id: string;
        callback: (response: CredentialResponse) => void;
        ux_mode?: "popup" | "redirect";
      }) => void;
      prompt: () => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleAccounts;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Identity indisponível."));
  }
  if (window.google?.accounts?.id) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GOOGLE_SCRIPT_SRC}"]`,
    );
    const script = existing ?? document.createElement("script");

    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener("error", () => reject(new Error("Falha ao carregar o Google.")), {
      once: true,
    });

    if (!existing) {
      script.src = GOOGLE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  });

  return scriptPromise;
}

/** Abre o popup do Google e resolve com o ID token (credential). */
export async function requestGoogleCredential(): Promise<string> {
  if (!googleClientId) {
    if (import.meta.env.DEV) return getDemoCredential();
    throw new Error("GOOGLE_NOT_CONFIGURED");
  }

  await loadGoogleScript();
  const google = window.google;
  if (!google?.accounts?.id) throw new Error("Google Identity indisponível.");

  return new Promise<string>((resolve, reject) => {
    google.accounts.id.initialize({
      client_id: googleClientId,
      ux_mode: "popup",
      callback: (response) => {
        if (response.credential) resolve(response.credential);
        else reject(new Error("Login com Google cancelado."));
      },
    });
    google.accounts.id.prompt();
  });
}

/**
 * Credential sintética de desenvolvimento — discriminada por prefixo para o
 * backend reconhecer e gerar uma conta de demonstração quando o OAuth ainda
 * não estiver configurado.
 */
function getDemoCredential(): string {
  return "demo-google-account";
}
