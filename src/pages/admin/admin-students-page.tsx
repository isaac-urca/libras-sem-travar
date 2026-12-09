import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownUp,
  Ban,
  CheckCircle2,
  Eye,
  Loader2,
  MoreVertical,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/contexts/toast-context";
import { useAuth } from "@/contexts/auth-context";
import { getErrorMessage } from "@/lib/auth-api";
import {
  getStudentDetails,
  listStudents,
  resetStudentProgress,
  setStudentActive,
  setStudentPlan,
  setStudentRole,
} from "@/services/admin-service";
import type { AdminStudent, AdminStudentDetails, ProfilePlan } from "@/types/admin";
import type { UserRole } from "@/types/libras";
import {
  ConfirmDialog,
  PLAN_LABELS,
  SkeletonTable,
  formatDate,
  relativeTime,
} from "@/components/admin/admin-ui";
import { cn } from "@/lib/utils";

type PlanFilter = "all" | ProfilePlan;
type StatusFilter = "all" | "started" | "in_progress" | "completed";

const STATUS_LABELS: Record<StatusFilter, string> = {
  all: "Status de progresso",
  started: "Iniciou Dia 1",
  in_progress: "No Meio da Trilha",
  completed: "Concluiu 7 Dias",
};

function planBadge(plan: ProfilePlan) {
  if (plan === "pro") return <Badge variant="accent">{PLAN_LABELS.pro}</Badge>;
  if (plan === "paid") return <Badge variant="default">{PLAN_LABELS.paid}</Badge>;
  return <Badge variant="muted">{PLAN_LABELS.free}</Badge>;
}

/* ------------------------------------------------------------------ */
/* Menu de ações (dropdown de três pontos)                             */
/* ------------------------------------------------------------------ */

interface RowActionsProps {
  student: AdminStudent;
  isSelf: boolean;
  onDetails: () => void;
  onChangeRole: () => void;
  onChangePlan: (plan: ProfilePlan) => void;
  onReset: () => void;
  onToggleActive: () => void;
}

function RowActions({
  student,
  isSelf,
  onDetails,
  onChangeRole,
  onChangePlan,
  onReset,
  onToggleActive,
}: RowActionsProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);

  const item = "flex min-h-touch w-full items-center gap-2 px-3 text-left text-guidance font-medium transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary disabled:opacity-50";

  return (
    <div className="relative inline-block" onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Ações de ${student.fullName}`}
        onClick={() => setOpen((value) => !value)}
        className="flex h-9 w-9 items-center justify-center rounded-full text-content-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <MoreVertical className="h-5 w-5" aria-hidden />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-1 w-60 overflow-hidden rounded-2xl border border-line bg-surface-card shadow-lg animate-fade-up"
        >
          <button type="button" role="menuitem" className={item} onClick={() => { setOpen(false); onDetails(); }}>
            <Eye className="h-4 w-4 text-content-muted" aria-hidden /> Ver detalhes
          </button>
          <button
            type="button"
            role="menuitem"
            className={cn(item, "border-t border-line")}
            disabled={isSelf}
            onClick={() => { setOpen(false); onChangeRole(); }}
          >
            <ShieldCheck className="h-4 w-4 text-content-muted" aria-hidden />
            {student.role === "admin" ? "Tornar usuário comum" : "Promover a administrador"}
          </button>
          <div className="border-t border-line px-3 py-2">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-content-muted">Plano</p>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(PLAN_LABELS) as ProfilePlan[]).map((plan) => (
                <button
                  key={plan}
                  type="button"
                  role="menuitem"
                  onClick={() => { setOpen(false); if (plan !== student.plan) onChangePlan(plan); }}
                  className={cn(
                    "rounded-full px-2 py-1 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    plan === student.plan
                      ? "bg-primary text-white"
                      : "bg-surface-muted text-content-muted hover:text-content",
                  )}
                >
                  {PLAN_LABELS[plan]}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            role="menuitem"
            className={cn(item, "border-t border-line")}
            onClick={() => { setOpen(false); onReset(); }}
          >
            <RotateCcw className="h-4 w-4 text-accent-hover" aria-hidden /> Resetar progresso
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={isSelf}
            className={cn(
              item,
              "border-t border-line",
              student.isActive ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-300",
            )}
            onClick={() => { setOpen(false); onToggleActive(); }}
          >
            {student.isActive ? (
              <Ban className="h-4 w-4" aria-hidden />
            ) : (
              <CheckCircle2 className="h-4 w-4" aria-hidden />
            )}
            {student.isActive ? "Bloquear acesso" : "Desbloquear acesso"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Página                                                              */
/* ------------------------------------------------------------------ */

export function AdminStudentsPage() {
  const toast = useToast();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<AdminStudent[]>([]);
  const [search, setSearch] = useState("");
  const [plan, setPlan] = useState<PlanFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [newestFirst, setNewestFirst] = useState(true);

  const [details, setDetails] = useState<AdminStudentDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const [roleTarget, setRoleTarget] = useState<AdminStudent | null>(null);
  const [resetTarget, setResetTarget] = useState<AdminStudent | null>(null);
  const [activeTarget, setActiveTarget] = useState<AdminStudent | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setStudents(await listStudents());
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const result = students.filter((student) => {
      if (term && !`${student.fullName} ${student.email}`.toLowerCase().includes(term)) return false;
      if (plan !== "all" && student.plan !== plan) return false;
      if (status !== "all" && student.progressStatus !== status) return false;
      return true;
    });
    return result.sort((a, b) => {
      const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return newestFirst ? -diff : diff;
    });
  }, [students, search, plan, status, newestFirst]);

  /* ---------------------------- Ações ----------------------------- */

  async function openDetails(student: AdminStudent) {
    setDetailsOpen(true);
    setDetailsLoading(true);
    setDetailsError(null);
    setDetails(null);
    try {
      setDetails(await getStudentDetails(student.id));
    } catch (error) {
      setDetailsError(getErrorMessage(error));
    } finally {
      setDetailsLoading(false);
    }
  }

  async function confirmRole() {
    if (!roleTarget) return;
    setBusy(true);
    try {
      const nextRole: UserRole = roleTarget.role === "admin" ? "user" : "admin";
      await setStudentRole(roleTarget.id, nextRole);
      setStudents((current) =>
        current.map((item) => (item.id === roleTarget.id ? { ...item, role: nextRole } : item)),
      );
      toast.success(`Papel atualizado para ${nextRole === "admin" ? "administrador" : "usuário"}.`);
      setRoleTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function confirmReset() {
    if (!resetTarget) return;
    setBusy(true);
    try {
      const result = await resetStudentProgress(resetTarget.id);
      toast.success(
        `Progresso resetado (${result.deletedProgress} registros de missão removidos).`,
      );
      setResetTarget(null);
      void load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function confirmToggleActive() {
    if (!activeTarget) return;
    setBusy(true);
    const nextActive = !activeTarget.isActive;
    try {
      await setStudentActive(activeTarget.id, nextActive);
      setStudents((current) =>
        current.map((item) =>
          item.id === activeTarget.id ? { ...item, isActive: nextActive } : item,
        ),
      );
      toast.success(nextActive ? "Acesso desbloqueado." : "Acesso bloqueado e sessões encerradas.");
      setActiveTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function changePlan(student: AdminStudent, nextPlan: ProfilePlan) {
    try {
      await setStudentPlan(student.id, nextPlan);
      setStudents((current) =>
        current.map((item) => (item.id === student.id ? { ...item, plan: nextPlan } : item)),
      );
      toast.success(`Plano alterado para ${PLAN_LABELS[nextPlan]}.`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  return (
    <div className="space-y-4 animate-fade-up">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-mission text-content">Alunos e Usuários</h1>
          <p className="mt-1 text-guidance text-content-muted">
            {loading ? "Carregando…" : `${students.length} contas cadastradas`}
          </p>
        </div>
      </header>

      {/* Filtros */}
      <Card compact className="space-y-3">
        <Input
          label="Buscar aluno"
          placeholder="Nome ou e-mail…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          leading={<Search className="h-4 w-4 text-content-muted" aria-hidden />}
        />
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-content">
            Plano
            <select
              value={plan}
              onChange={(event) => setPlan(event.target.value as PlanFilter)}
              className="min-h-touch rounded-xl border border-line bg-surface-card px-3 text-sm text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <option value="all">Todos os planos</option>
              <option value="free">{PLAN_LABELS.free}</option>
              <option value="paid">{PLAN_LABELS.paid}</option>
              <option value="pro">{PLAN_LABELS.pro}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-content">
            Progresso
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as StatusFilter)}
              className="min-h-touch rounded-xl border border-line bg-surface-card px-3 text-sm text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {(Object.keys(STATUS_LABELS) as StatusFilter[]).map((key) => (
                <option key={key} value={key}>{STATUS_LABELS[key]}</option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <Button
              variant="outline"
              fullWidth
              onClick={() => setNewestFirst((value) => !value)}
              leftIcon={<ArrowDownUp className="h-4 w-4" aria-hidden />}
            >
              {newestFirst ? "Mais recentes" : "Mais antigos"}
            </Button>
          </div>
        </div>
      </Card>

      {/* Tabela */}
      {loading ? (
        <SkeletonTable rows={6} columns={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users />}
          title="Nenhum aluno encontrado"
          description="Ajuste a busca ou os filtros para encontrar outro aluno."
          action={
            <Button variant="outline" onClick={() => { setSearch(""); setPlan("all"); setStatus("all"); }}>
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <>
          {/* Desktop */}
          <div className="hidden overflow-x-auto rounded-2xl border border-line bg-surface-card lg:block">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-surface-muted/60 text-[11px] uppercase tracking-wide text-content-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Aluno</th>
                  <th className="px-4 py-3 font-semibold">Plano e Conta</th>
                  <th className="px-4 py-3 font-semibold">Progresso</th>
                  <th className="px-4 py-3 font-semibold">Cadastro / Último acesso</th>
                  <th className="px-4 py-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((student) => (
                  <tr key={student.id} className="hover:bg-surface-muted/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-light text-sm font-bold text-primary-dark dark:bg-primary/20 dark:text-primary">
                          {student.avatarUrl ? (
                            <img src={student.avatarUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            (student.fullName.charAt(0) || "A").toUpperCase()
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-content">
                            {student.fullName}
                            {student.id === user?.id ? (
                              <span className="ml-1 text-[11px] text-content-muted">(você)</span>
                            ) : null}
                          </p>
                          <p className="truncate text-[12px] text-content-muted">{student.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        {planBadge(student.plan)}
                        <div className="flex flex-wrap gap-1">
                          {student.role === "admin" ? <Badge variant="primary">Admin</Badge> : null}
                          {student.isActive ? (
                            <Badge variant="success">Ativo</Badge>
                          ) : (
                            <Badge variant="outline" className="text-red-600 dark:text-red-400">Bloqueado</Badge>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-content">
                        {student.dayLabel}/07 ({student.completionPercent}%)
                      </p>
                      <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-surface-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${student.completionPercent}%` }} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-content-muted">
                      <p>Cadastro: {formatDate(student.createdAt)}</p>
                      <p>Acesso: {relativeTime(student.lastLoginAt)}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <RowActions
                        student={student}
                        isSelf={student.id === user?.id}
                        onDetails={() => void openDetails(student)}
                        onChangeRole={() => setRoleTarget(student)}
                        onChangePlan={(next) => void changePlan(student, next)}
                        onReset={() => setResetTarget(student)}
                        onToggleActive={() => setActiveTarget(student)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile */}
          <ul className="space-y-2 lg:hidden">
            {filtered.map((student) => (
              <li key={student.id}>
                <Card compact className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-light text-sm font-bold text-primary-dark dark:bg-primary/20 dark:text-primary">
                    {student.avatarUrl ? (
                      <img src={student.avatarUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      (student.fullName.charAt(0) || "A").toUpperCase()
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-content">{student.fullName}</p>
                    <p className="truncate text-[12px] text-content-muted">{student.email}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      {planBadge(student.plan)}
                      {!student.isActive ? (
                        <Badge variant="outline" className="text-red-600 dark:text-red-400">Bloqueado</Badge>
                      ) : null}
                      <span className="text-[11px] text-content-muted">
                        {student.dayLabel}/07 · {student.completionPercent}%
                      </span>
                    </div>
                  </div>
                  <RowActions
                    student={student}
                    isSelf={student.id === user?.id}
                    onDetails={() => void openDetails(student)}
                    onChangeRole={() => setRoleTarget(student)}
                    onChangePlan={(next) => void changePlan(student, next)}
                    onReset={() => setResetTarget(student)}
                    onToggleActive={() => setActiveTarget(student)}
                  />
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Modal de detalhes */}
      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="Detalhes do aluno"
        description="Histórico completo de missões, anotações e conversas com o Tutor IA."
      >
        {detailsLoading ? (
          <div className="flex items-center gap-2 py-10 text-guidance text-content-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Carregando histórico…
          </div>
        ) : detailsError ? (
          <p className="py-6 text-guidance text-red-600 dark:text-red-400">{detailsError}</p>
        ) : details ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
            <div className="rounded-xl border border-line bg-surface-muted/50 p-3">
              <p className="text-sm font-semibold text-content">{details.student.fullName}</p>
              <p className="text-[12px] text-content-muted">{details.student.email}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {planBadge(details.student.plan)}
                <Badge variant={details.student.role === "admin" ? "primary" : "muted"}>
                  {details.student.role === "admin" ? "Administrador" : "Aluno"}
                </Badge>
                <Badge variant="outline">{details.student.dayLabel}/07</Badge>
              </div>
            </div>

            <section>
              <h3 className="mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-content-muted">
                Missões concluídas
              </h3>
              {details.progress.length === 0 ? (
                <p className="text-guidance text-content-muted">Nenhuma missão iniciada.</p>
              ) : (
                <ul className="space-y-1">
                  {details.progress.map((item) => (
                    <li key={item.dayNumber} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 text-[13px]">
                      <span className="text-content">Dia {String(item.dayNumber).padStart(2, "0")} · {item.title}</span>
                      <Badge variant={item.status === "completed" ? "success" : "muted"}>
                        {item.status === "completed" ? "Concluída" : item.status === "in_progress" ? "Em andamento" : "Não iniciada"}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h3 className="mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-content-muted">
                Anotações salvas
              </h3>
              {details.notes.length === 0 ? (
                <p className="text-guidance text-content-muted">Nenhuma anotação.</p>
              ) : (
                <ul className="space-y-2">
                  {details.notes.map((note) => (
                    <li key={note.dayNumber} className="rounded-lg border border-line p-2.5">
                      <p className="text-[11px] font-semibold text-primary-dark dark:text-primary">Dia {String(note.dayNumber).padStart(2, "0")}</p>
                      <p className="whitespace-pre-wrap text-[13px] text-content">{note.content}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h3 className="mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-content-muted">
                Conversas com o Tutor IA
              </h3>
              {details.conversations.length === 0 ? (
                <p className="text-guidance text-content-muted">Nenhuma conversa registrada.</p>
              ) : (
                <ul className="space-y-2">
                  {details.conversations.map((item) => (
                    <li key={item.id} className="rounded-lg border border-line p-2.5 text-[13px]">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-content-muted">
                        <span>{item.missionDay ? `Dia ${String(item.missionDay).padStart(2, "0")}` : "Sem missão"}</span>
                        <span>{formatDate(item.createdAt)}</span>
                      </div>
                      <p className="mt-1 font-semibold text-content">Q: {item.question}</p>
                      <p className="mt-0.5 whitespace-pre-wrap text-content-muted">R: {item.answer || "—"}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : null}
      </Dialog>

      {/* Confirmações */}
      <ConfirmDialog
        open={Boolean(roleTarget)}
        onClose={() => setRoleTarget(null)}
        onConfirm={() => void confirmRole()}
        title="Alterar papel do usuário"
        description={
          roleTarget
            ? `Você está ${roleTarget.role === "admin" ? "removendo os privilégios de administrador de" : "concedendo acesso administrativo total a"} ${roleTarget.fullName}. Essa ação afeta as permissões imediatamente.`
            : ""
        }
        confirmLabel="Confirmar alteração"
        busy={busy}
      />

      <ConfirmDialog
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        onConfirm={() => void confirmReset()}
        title="Resetar progresso do desafio"
        description={
          resetTarget
            ? `Isso apagará todo o progresso, anotações e sinais salvos de ${resetTarget.fullName}. O aluno voltará ao Dia 01. Ação irreversível.`
            : ""
        }
        confirmLabel="Resetar progresso"
        busy={busy}
      />

      <ConfirmDialog
        open={Boolean(activeTarget)}
        onClose={() => setActiveTarget(null)}
        onConfirm={() => void confirmToggleActive()}
        title={activeTarget?.isActive ? "Bloquear acesso" : "Desbloquear acesso"}
        description={
          activeTarget
            ? activeTarget.isActive
              ? `${activeTarget.fullName} perderá o acesso imediatamente e todas as sessões ativas serão encerradas.`
              : `${activeTarget.fullName} poderá voltar a acessar o desafio com a conta atual.`
            : ""
        }
        tone={activeTarget?.isActive ? "danger" : "primary"}
        confirmLabel={activeTarget?.isActive ? "Bloquear" : "Desbloquear"}
        busy={busy}
      />
    </div>
  );
}
