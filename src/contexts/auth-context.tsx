import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ApiError,
  authApi,
  clearStoredToken,
  getErrorMessage,
  getStoredToken,
  storeToken,
  type AuthSession,
  type PublicUser,
} from "@/lib/auth-api";
import { requestGoogleCredential } from "@/lib/google-auth";

interface AuthResult {
  user: PublicUser;
  session: AuthSession;
}

interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
}

interface SignInInput {
  email: string;
  password: string;
  remember: boolean;
}

interface AuthContextValue {
  user: PublicUser | null;
  session: AuthSession | null;
  loading: boolean;
  /** Cadastro por e-mail/senha (já entra logado). */
  signUp: (input: SignUpInput) => Promise<void>;
  /** Login por e-mail/senha. */
  signIn: (input: SignInInput) => Promise<void>;
  /** Login/registro via Google OAuth. */
  signInWithGoogle: () => Promise<void>;
  /** Envia o e-mail/token de recuperação. */
  requestPasswordReset: (email: string) => Promise<void>;
  /** Redefine a senha a partir do token recebido por e-mail. */
  resetPassword: (token: string, password: string) => Promise<void>;
  /** Encerra a sessão local e no servidor. */
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function applyAuthResult(result: AuthResult) {
  storeToken(result.session.token);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  // Restaura a sessão persistida ao abrir o app.
  useEffect(() => {
    let cancelled = false;

    async function restore() {
      const token = getStoredToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const result = await authApi.getSession();
        if (cancelled) return;
        applyAuthResult(result);
        setUser(result.user);
        setSession(result.session);
      } catch (error) {
        if (cancelled) return;
        // Token inválido/expirado ou servidor fora: força novo login.
        if (error instanceof ApiError && error.code === "unauthorized") {
          clearStoredToken();
        }
        setUser(null);
        setSession(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const result = await authApi.register(input);
    applyAuthResult(result);
    setUser(result.user);
    setSession(result.session);
  }, []);

  const signIn = useCallback(async (input: SignInInput) => {
    const result = await authApi.login(input);
    applyAuthResult(result);
    setUser(result.user);
    setSession(result.session);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const credential = await requestGoogleCredential();
    const result = await authApi.loginWithGoogle(credential);
    applyAuthResult(result);
    setUser(result.user);
    setSession(result.session);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await authApi.requestPasswordReset(email.trim());
  }, []);

  const resetPassword = useCallback(async (token: string, password: string) => {
    await authApi.resetPassword({ token, password });
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* mesmo se o servidor falhar, encerramos a sessão local */
    } finally {
      clearStoredToken();
      setUser(null);
      setSession(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      loading,
      signUp,
      signIn,
      signInWithGoogle,
      requestPasswordReset,
      resetPassword,
      signOut,
    }),
    [
      user,
      session,
      loading,
      signUp,
      signIn,
      signInWithGoogle,
      requestPasswordReset,
      resetPassword,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de <AuthProvider>");
  return ctx;
}

export { getErrorMessage };
