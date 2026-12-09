/**
 * Verificação da Etapa 5: fluxo da missão + notas + revisão (sem framework).
 *
 * Usa os serviços reais do SQLite, replicando o que as rotas /api/app expõem.
 *
 * Uso: node server/mission-flow-test.mjs
 */
import "./db.mjs";
import { register } from "./auth-service.mjs";
import {
  completeMission,
  getMissionDetails,
  getMissionsWithUserProgress,
  requireAuth,
  startMission,
} from "./content-service.mjs";
import {
  deleteMissionNote,
  getMissionNote,
  listMissionNotes,
  saveMissionNote,
} from "./notes-service.mjs";
import { getReviewCatalog } from "./review-service.mjs";

let failures = 0;
const log = (ok, name, detail = "") => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? "✓" : "✗"} ${name}${detail && !ok ? ` — ${detail}` : ""}`);
};

const email = `flow_${Date.now()}@exemplo.com`;
const { session } = register(
  { email, password: "senha123", fullName: "Joana Teste" },
  "mission-flow-test",
);
const auth = requireAuth(session.token);

const missions = getMissionsWithUserProgress(auth);
const day1 = missions.find((m) => m.dayNumber === 1);
const day2 = missions.find((m) => m.dayNumber === 2);
const day3 = missions.find((m) => m.dayNumber === 3);

const detail = getMissionDetails(auth, day1.id);
log(detail.signs.length >= 3, "detalhe traz sinais do dia", String(detail.signs.length));
log(detail.practices.length >= 1, "detalhe traz prática (cenário)");
log(
  detail.signs.every((s) => s.videoUrl && s.executionTips && s.linguisticNotes),
  "sinais trazem vídeo, dicas e contexto",
);
log(detail.note === null, "nota inicia nula");

const started = startMission(auth, day1.id);
log(started.status === "in_progress", "start marca in_progress", started.status);

// CRUD de nota
const created = saveMissionNote(auth, day1.id, "  lembrar da palma  ");
log(created.note?.content === "lembrar da palma", "nota criada (trim)", created.note?.content);
const edited = saveMissionNote(auth, day1.id, "palma e expressão facial");
log(edited.note?.content === "palma e expressão facial", "nota editada");
log(getMissionNote(auth, day1.id)?.content === "palma e expressão facial", "nota lida");
log(listMissionNotes(auth).length === 1, "lista de notas tem 1 item");
log(getMissionDetails(auth, day1.id).note === "palma e expressão facial", "detalhe inclui nota");

// Catálogo de revisão vazio antes de concluir
const empty = getReviewCatalog(auth);
log(empty.signs.length === 0, "revisão vazia sem missões concluídas");
log(empty.days.length === 0, "revisão sem dias desbloqueados");

const done = completeMission(auth, day1.id, "prática concluída");
log(done.progress.status === "completed", "conclusão persiste status");
log(Boolean(done.progress.completedAt), "conclusão carimba completed_at");
log(done.currentDay === 2, "jornada avança para o Dia 02", String(done.currentDay));

const review1 = getReviewCatalog(auth);
log(review1.signs.length === detail.signs.length, "revisão lista sinais do Dia 01");
log(review1.days.join(",") === "1", "revisão só tem o Dia 01", review1.days.join(","));
log(
  review1.signs.every((s) => s.mission.dayNumber === 1 && s.category === "Apresentação"),
  "sinais com dia e categoria",
);
log(
  review1.signs.every((s) => s.note === "palma e expressão facial"),
  "revisão traz a nota do aluno",
);

// Concluir o dia 2 libera seus sinais
completeMission(auth, day2.id);
const review2 = getReviewCatalog(auth);
log(review2.signs.length > review1.signs.length, "revisão cresce com o Dia 02");
log(review2.days.includes(2), "Dia 02 aparece na revisão");
log(!review2.days.includes(3), "Dia 03 segue bloqueado na revisão");
log(!getMissionDetails(auth, day3.id).userProgress, "Dia 03 sem progresso");

// Excluir nota
const removed = deleteMissionNote(auth, day1.id);
log(removed.deleted === true, "nota excluída");
log(getMissionNote(auth, day1.id) === null, "nota some após excluir");
log(getReviewCatalog(auth).signs.every((s) => s.note === ""), "revisão reflete exclusão");

// Nota vazia remove
saveMissionNote(auth, day2.id, "temporária");
const cleared = saveMissionNote(auth, day2.id, "   ");
log(cleared.note === null && cleared.deleted === true, "nota vazia remove o registro");

// Revisita de missão concluída mantém registros
const revisit = getMissionDetails(auth, day1.id);
log(revisit.status === "completed", "missão concluída pode ser revisitada");
log(Boolean(revisit.userProgress?.completedAt), "completed_at preservado na revisita");

console.log(failures === 0 ? "\nEtapa 5: fluxo OK" : `\n${failures} falha(s)`);
process.exitCode = failures === 0 ? 0 : 1;
