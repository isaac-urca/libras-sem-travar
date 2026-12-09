import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
import { AdminRoute } from "@/components/auth/admin-route";
import { AdminLayout } from "@/components/admin/admin-layout";
import { ProtectedRoute, PublicOnlyRoute } from "@/components/auth/protected-route";
import { AppShell } from "@/components/layout/app-shell";
import { AdminAiLogsPage } from "@/pages/admin/admin-ai-logs-page";
import { AdminContentPage } from "@/pages/admin/admin-content-page";
import { AdminOverviewPage } from "@/pages/admin/admin-overview-page";
import { AdminStudentsPage } from "@/pages/admin/admin-students-page";
import { AdminSupportPage } from "@/pages/admin/admin-support-page";
import { DashboardPage } from "@/pages/dashboard-page";
import { ForgotPasswordPage } from "@/pages/forgot-password-page";
import { HomePage } from "@/pages/home-page";
import { LoginPage } from "@/pages/login-page";
import { MissionPage } from "@/pages/mission-page";
import { NotFoundPage } from "@/pages/not-found-page";
import { ProfilePage } from "@/pages/profile-page";
import { ProgressPage } from "@/pages/progress-page";
import { RegisterPage } from "@/pages/register-page";
import { ResetPasswordPage } from "@/pages/reset-password-page";
import { ReviewPage } from "@/pages/review-page";

/*
 * Rotas privadas:
 *   /                → DashboardPage (Painel Principal do aluno)
 *   /dashboard, /app → aliases que redirecionam para o painel
 *   /jornada         → HomePage (visão de introdução à jornada)
 *   /missoes/:id     → MissionPage (dia 1..7 ou id real; alias /missoes/dia/:id)
 *   /revisao         → ReviewPage (sinais das missões concluídas)
 */
const router = createBrowserRouter([
  /* ---- Rotas públicas (acesso apenas quando deslogado) ---- */
  {
    path: "/login",
    element: (
      <PublicOnlyRoute>
        <LoginPage />
      </PublicOnlyRoute>
    ),
  },
  {
    path: "/cadastro",
    element: (
      <PublicOnlyRoute>
        <RegisterPage />
      </PublicOnlyRoute>
    ),
  },
  {
    path: "/recuperar-senha",
    element: (
      <PublicOnlyRoute>
        <ForgotPasswordPage />
      </PublicOnlyRoute>
    ),
  },
  {
    /* O link de recuperação traz ?token=: liberado mesmo logado, pois
       redirecionaria impedindo concluir a redefinição. */
    path: "/redefinir-senha",
    element: <ResetPasswordPage />,
  },

  /* ---- Rotas privadas (exigem sessão ativa) ---- */
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "dashboard", element: <Navigate to="/" replace /> },
      { path: "app", element: <Navigate to="/" replace /> },
      { path: "jornada", element: <HomePage /> },
      { path: "missoes/dia/:id", element: <MissionPage /> },
      { path: "missoes/:id", element: <MissionPage /> },
      { path: "missao/:id", element: <MissionPage /> },
      { path: "missoes", element: <ReviewPage /> },
      { path: "revisao", element: <ReviewPage /> },
      { path: "progresso", element: <ProgressPage /> },
      { path: "perfil", element: <ProfilePage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },

  /* ---- Área Administrativa (exige role === 'admin') ---- */
  {
    path: "/admin",
    element: (
      <AdminRoute>
        <AdminLayout />
      </AdminRoute>
    ),
    children: [
      { index: true, element: <AdminOverviewPage /> },
      { path: "usuarios", element: <AdminStudentsPage /> },
      { path: "conteudo", element: <AdminContentPage /> },
      { path: "ia-logs", element: <AdminAiLogsPage /> },
      { path: "suporte", element: <AdminSupportPage /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
