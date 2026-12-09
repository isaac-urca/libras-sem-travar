import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Clock,
  Eye,
  GraduationCap,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/contexts/toast-context";
import { getErrorMessage } from "@/lib/auth-api";
import {
  createSign,
  deleteSign,
  getAdminMissions,
  moveSign,
  updateMission,
  updateSign,
} from "@/services/admin-service";
import type { AdminMission, UpsertSignInput } from "@/types/admin";
import type { MissionSign } from "@/types/libras";
import { ConfirmDialog, SkeletonTable } from "@/components/admin/admin-ui";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Prévia do vídeo (MP4, YouTube, Vimeo, Cloudflare Stream)            */
/* ------------------------------------------------------------------ */

function VideoPreview({ url }: { url: string }) {
  const trimmed = url.trim();

  const youtube = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/,
  );
  if (youtube) {
    return (
      <iframe
        className="aspect-video w-full rounded-xl border border-line"
        src={`https://www.youtube.com/embed/${youtube[1]}`}
        title="Pré-visualização do vídeo"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  const vimeo = trimmed.match(/vimeo\.com\/(\d+)/);
  if (vimeo) {
    return (
      <iframe
        className="aspect-video w-full rounded-xl border border-line"
        src={`https://player.vimeo.com/video/${vimeo[1]}`}
        title="Pré-visualização do vídeo"
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
      />
    );
  }

  const cloudflare = trimmed.match(/customer-[a-z0-9]+\.cloudflarestream\.com\/([a-z0-9]+)/i);
  if (cloudflare) {
    return (
      <iframe
        className="aspect-video w-full rounded-xl border border-line"
        src={`https://iframe.videodelivery.net/${cloudflare[1]}`}
        title="Pré-visualização do vídeo"
        allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    );
  }

  if (!trimmed) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-xl border border-dashed border-line bg-surface-muted/60 text-guidance text-content-muted">
        Informe a URL do vídeo para visualizar
      </div>
    );
  }

  return (
    <video
      className="aspect-video w-full rounded-xl border border-line bg-black"
      src={trimmed}
      controls
      preload="metadata"
    />
  );
}

/* ------------------------------------------------------------------ */
/* Modal de sinal                                                      */
/* ------------------------------------------------------------------ */

interface SignFormValues {
  name: string;
  videoUrl: string;
  executionTips: string;
  linguisticNotes: string;
}

const EMPTY_SIGN: SignFormValues = {
  name: "",
  videoUrl: "",
  executionTips: "",
  linguisticNotes: "",
};

function SignDialog({
  open,
  onClose,
  mission,
  sign,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  mission: AdminMission | null;
  sign: MissionSign | null;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [values, setValues] = useState<SignFormValues>(EMPTY_SIGN);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValues(
      sign
        ? {
            name: sign.name,
            videoUrl: sign.videoUrl,
            executionTips: sign.executionTips,
            linguisticNotes: sign.linguisticNotes,
          }
        : EMPTY_SIGN,
    );
  }, [open, sign]);

  const set = <K extends keyof SignFormValues>(key: K, value: SignFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  async function handleSave() {
    if (!mission) return;
    if (!values.name.trim() || !values.videoUrl.trim()) {
      toast.error("Nome do sinal e URL do vídeo são obrigatórios.");
      return;
    }
    setSaving(true);
    const payload: UpsertSignInput = { ...values };
    try {
      if (sign) {
        await updateSign(sign.id, payload);
        toast.success("Sinal atualizado com sucesso.");
      } else {
        await createSign(mission.id, payload);
        toast.success("Sinal adicionado à missão.");
      }
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const textarea =
    "w-full rounded-xl border border-line bg-surface-card px-3 py-2 text-sm text-content placeholder:text-content-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={sign ? "Editar sinal" : "Novo sinal"}
      description={mission ? `${mission.title} · Dia ${String(mission.dayNumber).padStart(2, "0")}` : undefined}
    >
      <div className="max-h-[72vh] space-y-3 overflow-y-auto pr-1">
        <Input
          label="Nome do sinal"
          placeholder="Ex.: Bom dia"
          value={values.name}
          onChange={(event) => set("name", event.target.value)}
        />
        <Input
          label="URL do vídeo demonstrativo"
          hint="MP4, YouTube, Vimeo ou Cloudflare Stream."
          placeholder="https://…"
          value={values.videoUrl}
          onChange={(event) => set("videoUrl", event.target.value)}
        />

        <div className="rounded-xl border border-line bg-surface-muted/40 p-2">
          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-content-muted">
            <Eye className="h-3.5 w-3.5" aria-hidden /> Pré-visualizar vídeo
          </p>
          <VideoPreview url={values.videoUrl} />
        </div>

        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-content">
            Descrição da config. de mão, ponto de articulação e movimento
          </span>
          <textarea
            className={cn(textarea, "min-h-[88px]")}
            value={values.executionTips}
            onChange={(event) => set("executionTips", event.target.value)}
            placeholder="Ex.: mão aberta com a palma para frente, na altura do rosto…"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-content">
            Contexto de uso e exemplo prático
          </span>
          <textarea
            className={cn(textarea, "min-h-[72px]")}
            value={values.linguisticNotes}
            onChange={(event) => set("linguisticNotes", event.target.value)}
            placeholder="Ex.: usado ao encontrar alguém pela manhã…"
          />
        </label>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={saving} fullWidth>
            Cancelar
          </Button>
          <Button
            onClick={() => void handleSave()}
            disabled={saving}
            fullWidth
            leftIcon={
              saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />
            }
          >
            {sign ? "Salvar alterações" : "Adicionar sinal"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Editor da missão                                                    */
/* ------------------------------------------------------------------ */

function MissionEditor({ mission, onSaved }: { mission: AdminMission; onSaved: () => void }) {
  const toast = useToast();
  const [values, setValues] = useState({
    title: mission.title,
    objective: mission.objective,
    estimatedTimeMinutes: String(mission.estimatedTimeMinutes),
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setValues({
      title: mission.title,
      objective: mission.objective,
      estimatedTimeMinutes: String(mission.estimatedTimeMinutes),
    });
  }, [mission]);

  const dirty =
    values.title !== mission.title ||
    values.objective !== mission.objective ||
    values.estimatedTimeMinutes !== String(mission.estimatedTimeMinutes);

  async function handleSave() {
    setSaving(true);
    try {
      await updateMission(mission.id, {
        title: values.title,
        objective: values.objective,
        estimatedTimeMinutes: Number(values.estimatedTimeMinutes),
      });
      toast.success("Missão atualizada.");
      onSaved();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const textarea =
    "w-full rounded-xl border border-line bg-surface-card px-3 py-2 text-sm text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

  return (
    <div className="space-y-3 rounded-xl border border-line bg-surface-muted/30 p-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <Input
          label="Título da missão"
          value={values.title}
          onChange={(event) => setValues((current) => ({ ...current, title: event.target.value }))}
        />
        <Input
          label="Tempo (min)"
          type="number"
          min={1}
          max={180}
          value={values.estimatedTimeMinutes}
          onChange={(event) =>
            setValues((current) => ({ ...current, estimatedTimeMinutes: event.target.value }))
          }
          leading={<Clock className="h-4 w-4 text-content-muted" aria-hidden />}
        />
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-content">Objetivo pedagógico</span>
        <textarea
          className={cn(textarea, "min-h-[72px]")}
          value={values.objective}
          onChange={(event) => setValues((current) => ({ ...current, objective: event.target.value }))}
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-content">
          Dica cultural
        </span>
        <textarea
          className={cn(textarea, "min-h-[60px]")}
          value={values.objective}
          readOnly
          aria-readonly
          placeholder="As observações culturais por sinal ficam no cadastro de cada sinal."
        />
      </label>
      <div className="flex justify-end">
        <Button size="sm" onClick={() => void handleSave()} disabled={!dirty || saving}>
          {saving ? "Salvando…" : "Salvar missão"}
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Página                                                              */
/* ------------------------------------------------------------------ */

export function AdminContentPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [missions, setMissions] = useState<AdminMission[]>([]);
  const [openDay, setOpenDay] = useState<number | null>(1);
  const [editing, setEditing] = useState<number | null>(null);

  const [signDialog, setSignDialog] = useState<{ open: boolean; mission: AdminMission | null; sign: MissionSign | null }>({
    open: false,
    mission: null,
    sign: null,
  });
  const [deleteTarget, setDeleteTarget] = useState<{ mission: AdminMission; sign: MissionSign } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setMissions(await getAdminMissions());
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalSigns = useMemo(
    () => missions.reduce((sum, mission) => sum + mission.signs.length, 0),
    [missions],
  );

  async function handleMove(sign: MissionSign, direction: "up" | "down") {
    try {
      await moveSign(sign.id, direction);
      void load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteSign(deleteTarget.sign.id);
      toast.success("Sinal excluído.");
      setDeleteTarget(null);
      void load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 animate-fade-up">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-mission text-content">Gestão Pedagógica</h1>
          <p className="mt-1 text-guidance text-content-muted">
            Edite missões e sinais sem depender de código. {missions.length} dias · {totalSigns} sinais.
          </p>
        </div>
        <Badge variant="default" className="inline-flex">
          <GraduationCap className="h-3.5 w-3.5" aria-hidden /> Especialista LIBRAS
        </Badge>
      </header>

      {loading ? (
        <SkeletonTable rows={5} columns={3} />
      ) : (
        <ul className="space-y-3">
          {missions.map((mission) => {
            const isOpen = openDay === mission.dayNumber;
            return (
              <li key={mission.id}>
                <Card noPadding className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenDay(isOpen ? null : mission.dayNumber)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                  >
                    <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary">
                      <span className="text-[9px] font-bold uppercase leading-none">Dia</span>
                      <span className="text-base font-extrabold leading-none">
                        {String(mission.dayNumber).padStart(2, "0")}
                      </span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-content">{mission.title}</p>
                      <p className="truncate text-[12px] text-content-muted">
                        {mission.signs.length} sinais · {mission.estimatedTimeMinutes} min
                      </p>
                    </div>
                    <ChevronDown
                      className={cn("h-5 w-5 shrink-0 text-content-muted transition-transform", isOpen && "rotate-180")}
                      aria-hidden
                    />
                  </button>

                  {isOpen ? (
                    <div className="space-y-3 border-t border-line p-3 sm:p-4">
                      {editing === mission.dayNumber ? (
                        <MissionEditor
                          mission={mission}
                          onSaved={() => {
                            setEditing(null);
                            void load();
                          }}
                        />
                      ) : (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-label uppercase text-content-muted">Objetivo pedagógico</p>
                              <p className="text-guidance text-content">{mission.objective || "—"}</p>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setEditing(mission.dayNumber)}
                              leftIcon={<Pencil className="h-4 w-4" aria-hidden />}
                            >
                              Editar missão
                            </Button>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <h3 className="text-label uppercase text-content-muted">Sinais do dia</h3>
                        <Button
                          size="sm"
                          onClick={() =>
                            setSignDialog({ open: true, mission, sign: null })
                          }
                          leftIcon={<Plus className="h-4 w-4" aria-hidden />}
                        >
                          Novo sinal
                        </Button>
                      </div>

                      {mission.signs.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-guidance text-content-muted">
                          Nenhum sinal cadastrado neste dia ainda.
                        </p>
                      ) : (
                        <ul className="divide-y divide-line rounded-xl border border-line">
                          {mission.signs.map((sign, index) => (
                            <li key={sign.id} className="flex items-start gap-2 p-2.5">
                              <div className="flex flex-col gap-0.5 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => void handleMove(sign, "up")}
                                  disabled={index === 0}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-content-muted hover:bg-surface-muted disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                  aria-label={`Subir ${sign.name}`}
                                >
                                  <ArrowUp className="h-4 w-4" aria-hidden />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleMove(sign, "down")}
                                  disabled={index === mission.signs.length - 1}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-content-muted hover:bg-surface-muted disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                  aria-label={`Descer ${sign.name}`}
                                >
                                  <ArrowDown className="h-4 w-4" aria-hidden />
                                </button>
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-content">
                                  {sign.orderIndex}. {sign.name}
                                </p>
                                <p className="line-clamp-2 text-[12px] text-content-muted">
                                  {sign.executionTips || "Sem descrição"}
                                </p>
                                <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-content-muted">
                                  <Video className="h-3 w-3 shrink-0" aria-hidden />
                                  {sign.videoUrl}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => setSignDialog({ open: true, mission, sign })}
                                  className="flex h-9 w-9 items-center justify-center rounded-lg text-content-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                  aria-label={`Editar ${sign.name}`}
                                >
                                  <Pencil className="h-4 w-4" aria-hidden />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget({ mission, sign })}
                                  className="flex h-9 w-9 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                  aria-label={`Excluir ${sign.name}`}
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden />
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : null}
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <SignDialog
        open={signDialog.open}
        onClose={() => setSignDialog({ open: false, mission: null, sign: null })}
        mission={signDialog.mission}
        sign={signDialog.sign}
        onSaved={() => void load()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        title="Excluir sinal"
        description={
          deleteTarget
            ? `O sinal "${deleteTarget.sign.name}" será removido permanentemente do dia ${String(deleteTarget.mission.dayNumber).padStart(2, "0")}. Alunos que salvaram este sinal perderão o favorito.`
            : ""
        }
        confirmLabel="Excluir sinal"
        busy={busy}
      />
    </div>
  );
}
