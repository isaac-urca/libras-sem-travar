/**
 * Verificação rápida do contrato consumido pelo Dashboard (sem framework).
 *
 * Usa os serviços reais do SQLite (content-service + auth-service) no banco
 * inicializado, replicando exatamente o que as rotas /api/app devolvem e o que
 * o hook `useDashboard` consome.
 *
 * Uso: node server/dashboard-test.mjs
 */
import "./db.mjs";
import { register, getSession } from "./auth-service.mjs";
import {
  completeMission,
  getMissionsWithUserProgress,
  getProfile,
  getProgressSummary,
  listSavedSigns,
  requireAuth,
} from "./content-service.mjs";

let failures = 0;
const log = (ok, name, detail = "") => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? "✓" : "✗"} ${name}${detail && !ok ? ` — ${detail}` : ""}`);
};

const email = `dash_${Date.now()}@exemplo.com`;
const { session } = register(
  { email, password: "senha123", fullName: "Maria Silva Souza" },
  "dashboard-test",
);
const token = session.token;
const auth = requireAuth(token);
// Sessão persistida também precisa ser válida (restauração ao recarregar).
log(getSession(token).user.email === email, "sessão restaurável pelo token");

const profile = getProfile(auth);
log(profile.fullName === "Maria Silva Souza", "perfil traz fullName", profile.fullName);
log(profile.currentDay >= 1, "currentDay >= 1", String(profile.currentDay));

const missions = getMissionsWithUserProgress(auth);
log(missions.length === 7, "7 missões retornadas", String(missions.length));
log(
  missions.every((m, i) => i === 0 || missions[i - 1].dayNumber <= m.dayNumber),
  "missões ordenadas por day_number",
);
log(missions.every((m) => m.status === "not_started"), "usuário novo: todas not_started");
log(
  missions.every(
    (m) =>
      typeof m.title === "string" &&
      typeof m.subtitle === "string" &&
      Number.isFinite(m.estimatedTimeMinutes),
  ),
  "campos do card presentes",
);

const summary = getProgressSummary(auth);
log(summary.completedMissions === 0, "resumo inicia com 0 concluídas");
log(Array.isArray(listSavedSigns(auth)), "saved-signs responde lista");

// Concluir o Dia 01 → Dia 02 passa a ser a missão ativa.
const result = completeMission(auth, missions[0].id, "prática ok");
log(Boolean(result.progress.completedAt), "completed_at preenchido");

const after = getMissionsWithUserProgress(auth);
log(after[0].status === "completed", "missão 01 concluída");
log(after.filter((m) => m.status === "completed").length === 1, "exatamente 1 concluída");
log(after.find((m) => m.status !== "completed")?.dayNumber === 2, "ativa passa a ser o Dia 02");

const summary2 = getProgressSummary(auth);
log(summary2.completedMissions === 1, "resumo atualiza para 1");
log(summary2.currentDay === 2, "currentDay avança para 2", String(summary2.currentDay));

// Usuário sem token válido não acessa nada (RLS preservado).
let blocked = false;
try {
  requireAuth("token-invalido");
} catch {
  blocked = true;
}
log(blocked, "token inválido é rejeitado");

console.log(failures === 0 ? "\nDashboard: contrato OK" : `\n${failures} falha(s)`);
process.exitCode = failures === 0 ? 0 : 1;
