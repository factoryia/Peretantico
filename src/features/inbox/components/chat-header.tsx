"use client";

import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ContactAvatar } from "./contact-avatar";
import {
  Bot,
  Check,
  ChevronDown,
  CircleArrowUp,
  Eraser,
  Loader2,
  MoreVertical,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { labelChipClass, PIPELINE_STAGE_META } from "../utils/labels";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type CatalogLabel = { _id: string; name: string; color?: string | null };

export type AssignableUser = {
  userId: Id<"users">;
  name: string;
  email: string;
  roles: string[];
  isCurrentUser: boolean;
};

export function ChatHeader({
  contactId,
  title,
  phone,
  whatsappName,
  resolvedName,
  labels,
  catalogLabels,
  pipelineStage,
  botMuted,
  botMutedUntil,
  needsHuman,
  assignedUserId,
  assignedUserName,
  assignableUsers,
  onToggleBot,
  onEscalateToHuman,
  onResolveEscalation,
  onAssignUser,
  onAddLabel,
  onDeleted,
  onCleared,
}: {
  contactId: string;
  title: string;
  phone: string;
  whatsappName?: string | null;
  resolvedName?: string | null;
  labels: string[];
  catalogLabels: CatalogLabel[];
  pipelineStage?: "visitante" | "en_proceso" | "solicitud";
  botMuted: boolean;
  botMutedUntil: string | null;
  needsHuman?: boolean;
  assignedUserId?: Id<"users"> | null;
  assignedUserName?: string | null;
  assignableUsers: AssignableUser[];
  onToggleBot: () => void;
  onEscalateToHuman: () => void;
  onResolveEscalation: (reactivateBot: boolean) => void;
  onAssignUser: (userId: Id<"users"> | null) => void;
  onAddLabel: (name: string, color?: string) => Promise<boolean>;
  onDeleted?: () => void;
  onCleared?: () => void;
}) {
  const updateContactInbox = useMutation(api.conversationState.updateContactInbox);
  const deleteConversation = useMutation(api.conversationState.deleteConversationForContact);
  const clearConversation = useMutation(api.conversationState.clearConversationForContact);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [nameDraft, setNameDraft] = useState(resolvedName ?? "");
  const [localLabels, setLocalLabels] = useState(labels);
  const [newLabelName, setNewLabelName] = useState("");
  const [saving, setSaving] = useState(false);

  const stage = pipelineStage ? PIPELINE_STAGE_META[pipelineStage] : null;
  const currentUser = assignableUsers.find((u) => u.isCurrentUser);

  useEffect(() => {
    if (!menuOpen) setNameDraft(resolvedName ?? "");
  }, [resolvedName, menuOpen]);

  useEffect(() => {
    setLocalLabels(labels);
  }, [labels, contactId]);

  async function saveDisplayName() {
    const trimmed = nameDraft.trim();
    setSaving(true);
    try {
      await updateContactInbox({ contactId, displayName: trimmed });
      toast.success(trimmed ? "Contacto guardado" : "Nombre eliminado");
      setMenuOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar");
    } finally {
      setSaving(false);
    }
  }

  async function updateLabels(next: string[]) {
    const previous = localLabels;
    setLocalLabels(next);
    try {
      await updateContactInbox({ contactId, labels: next });
      toast.success(next.length ? "Etiquetas actualizadas" : "Etiquetas quitadas");
    } catch (err) {
      setLocalLabels(previous);
      toast.error(err instanceof Error ? err.message : "No se pudieron guardar las etiquetas");
    }
  }

  async function handleCreateAndAssign() {
    const trimmed = newLabelName.trim();
    if (!trimmed) return;
    const created = await onAddLabel(trimmed);
    if (!created) {
      toast.error("No se pudo crear la etiqueta (vacía, duplicada o reservada)");
      return;
    }
    const next = [...new Set([...localLabels, trimmed])];
    setNewLabelName("");
    await updateLabels(next);
    toast.success(`Etiqueta "${trimmed}" asignada`);
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteConversation({ contactId });
      toast.success("Conversación eliminada");
      setConfirmDeleteOpen(false);
      setMenuOpen(false);
      onDeleted?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo eliminar la conversación");
    } finally {
      setDeleting(false);
    }
  }

  async function handleClear() {
    setClearing(true);
    try {
      await clearConversation({ contactId });
      toast.success("Mensajes eliminados");
      setConfirmClearOpen(false);
      setMenuOpen(false);
      onCleared?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo vaciar la conversación");
    } finally {
      setClearing(false);
    }
  }

  return (
    <header className="shrink-0 border-b border-slate-200/80 bg-[#F0F2F5] px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <ContactAvatar name={title} />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-semibold text-slate-900">{title}</p>
              {stage ? (
                <span
                  className={cn(
                    "hidden sm:inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                    stage.className
                  )}
                >
                  {stage.label}
                </span>
              ) : null}
            </div>
            <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
              <span className="truncate tabular-nums">{phone}</span>
              {localLabels.slice(0, 2).map((label) => {
                const catalogColor = catalogLabels.find((item) => item.name === label)?.color;
                return (
                  <span
                    key={label}
                    className={cn(
                      "max-w-[100px] truncate rounded-md px-1.5 py-px text-[10px] font-medium",
                      labelChipClass(label, catalogColor)
                    )}
                  >
                    {label}
                  </span>
                );
              })}
              {localLabels.length > 2 ? (
                <span className="shrink-0 text-[10px] text-slate-400">
                  +{localLabels.length - 2}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* WhatsApp-style operational actions: Asignar, Escalar a humano, Activar/Pausar bot */}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {/* 1. Asignar asesor */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={cn(
                  "h-8 gap-1.5 rounded-lg bg-white px-2.5 text-xs font-medium shadow-2xs",
                  assignedUserName
                    ? "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 hover:text-indigo-800"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                )}
              >
                {assignedUserName ? (
                  <UserCheck className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <UserPlus className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="max-w-[110px] truncate">
                  {assignedUserName || "Asignar"}
                </span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60 rounded-xl border-slate-200 bg-white shadow-xl">
              <DropdownMenuLabel className="text-xs font-semibold text-slate-500">
                Asignar conversación
              </DropdownMenuLabel>
              {currentUser && assignedUserId !== currentUser.userId ? (
                <>
                  <DropdownMenuItem
                    className="rounded-lg font-medium text-sky-700 focus:bg-sky-50 focus:text-sky-800 cursor-pointer"
                    onClick={() => onAssignUser(currentUser.userId)}
                  >
                    <UserCheck className="mr-2 h-4 w-4 text-sky-600" />
                    Asignarme a mí ({currentUser.name})
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              ) : null}
              {assignableUsers.length === 0 ? (
                <p className="px-2 py-2 text-xs text-slate-400">
                  No hay asesores disponibles.
                </p>
              ) : (
                assignableUsers.map((user) => {
                  const isAssigned = assignedUserId === user.userId;
                  return (
                    <DropdownMenuItem
                      key={user.userId}
                      className="rounded-lg cursor-pointer"
                      onClick={() => onAssignUser(user.userId)}
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-medium text-slate-800">
                          {user.name}
                          {user.isCurrentUser ? " (Tú)" : ""}
                        </span>
                        {user.email ? (
                          <span className="truncate text-[11px] text-slate-400">
                            {user.email}
                          </span>
                        ) : null}
                      </span>
                      {isAssigned ? (
                        <Check className="ml-2 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : null}
                    </DropdownMenuItem>
                  );
                })
              )}
              {assignedUserId ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="rounded-lg text-rose-600 focus:bg-rose-50 focus:text-rose-700 cursor-pointer"
                    onClick={() => onAssignUser(null)}
                  >
                    <UserMinus className="mr-2 h-4 w-4" />
                    Quitar asignación
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* 2. Escalar a humano / Resolver */}
          {needsHuman ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 rounded-lg border-amber-300 bg-amber-50 px-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              onClick={() => onResolveEscalation(false)}
              title="Marcar escalamiento como resuelto"
            >
              <Check className="h-3.5 w-3.5" />
              Resolver
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 rounded-lg border-amber-200 bg-white px-2.5 text-xs font-medium text-amber-700 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
              onClick={onEscalateToHuman}
              title="Escalar esta conversación a un asesor humano y pausar el bot"
            >
              <CircleArrowUp className="h-3.5 w-3.5" />
              Escalar a humano
            </Button>
          )}

          {/* 3. Activar / Pausar Bot */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn(
              "h-8 gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all",
              botMuted
                ? "border-emerald-600 bg-[#00A884] text-white shadow-xs hover:bg-[#009675] hover:text-white"
                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-slate-300 hover:bg-white hover:text-slate-800"
            )}
            title={
              botMuted
                ? botMutedUntil
                  ? `Bot pausado hasta ${botMutedUntil}. Clic para activar.`
                  : "Bot pausado. Clic para activar el bot."
                : "Bot respondiendo automáticamente. Clic para pausar."
            }
            onClick={onToggleBot}
          >
            {botMuted ? (
              <>
                <PlayCircle className="h-3.5 w-3.5" />
                Activar bot
              </>
            ) : (
              <>
                <Bot className="h-3.5 w-3.5" />
                Bot activo
                <PauseCircle className="h-3 w-3 opacity-60" />
              </>
            )}
          </Button>

          {/* 4. Opciones */}
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-slate-500 hover:bg-black/[0.06] hover:text-slate-800"
                aria-label="Opciones del contacto"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72 rounded-xl border-slate-200 bg-white shadow-xl">
              <DropdownMenuLabel className="text-xs font-semibold text-slate-500">
                Guardar contacto
              </DropdownMenuLabel>
              <div className="px-2 pb-2">
                <div className="flex items-center gap-1.5">
                  <Input
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder="Nombre del cliente"
                    className="h-8 flex-1 text-sm"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void saveDisplayName();
                    }}
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 shrink-0 text-emerald-600 hover:bg-emerald-50"
                    disabled={saving}
                    onClick={() => void saveDisplayName()}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 shrink-0 text-slate-400"
                    onClick={() => setNameDraft(resolvedName ?? "")}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                {whatsappName && whatsappName !== resolvedName ? (
                  <p className="mt-1.5 px-0.5 text-[11px] text-slate-500">
                    WhatsApp: {whatsappName}
                  </p>
                ) : null}
              </div>

              <DropdownMenuSeparator />

              <DropdownMenuLabel className="text-xs font-semibold text-slate-500">
                Etiquetas
              </DropdownMenuLabel>
              <p className="px-2 pb-1 text-[11px] text-slate-400">
                Los estados del sistema no se editan aquí.
              </p>

              {catalogLabels.length === 0 ? (
                <p className="px-2 pb-2 text-xs text-slate-400">
                  Aún no hay etiquetas. Crea una abajo.
                </p>
              ) : (
                catalogLabels.map((item) => (
                  <DropdownMenuCheckboxItem
                    key={item._id}
                    checked={localLabels.includes(item.name)}
                    onSelect={(e) => e.preventDefault()}
                    onCheckedChange={(checked) => {
                      const next = checked
                        ? [...localLabels, item.name]
                        : localLabels.filter((l) => l !== item.name);
                      void updateLabels(next);
                    }}
                  >
                    <span
                      className={cn(
                        "mr-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium",
                        labelChipClass(item.name, item.color)
                      )}
                    >
                      {item.name}
                    </span>
                  </DropdownMenuCheckboxItem>
                ))
              )}

              <div className="px-2 py-2">
                <div className="flex items-center gap-1.5">
                  <Input
                    value={newLabelName}
                    onChange={(e) => setNewLabelName(e.target.value)}
                    placeholder="Nueva etiqueta"
                    className="h-8 flex-1 text-sm"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleCreateAndAssign();
                    }}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 shrink-0 text-sky-600 hover:bg-sky-50"
                    onClick={() => void handleCreateAndAssign()}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                className="rounded-lg cursor-pointer"
                onSelect={(e) => {
                  e.preventDefault();
                  setConfirmClearOpen(true);
                }}
              >
                <Eraser className="mr-2 h-4 w-4 text-slate-500" />
                Vaciar mensajes
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                className="rounded-lg cursor-pointer"
                onSelect={(e) => {
                  e.preventDefault();
                  setConfirmDeleteOpen(true);
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Eliminar conversación
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <AlertDialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Vaciar esta conversación?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borrarán todos los mensajes de {title}. El contacto se queda en la lista.
              Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={clearing}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={clearing}
              onClick={(e) => {
                e.preventDefault();
                void handleClear();
              }}
            >
              {clearing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Sí, vaciar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta conversación?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borrarán el chat de {title} y todos sus mensajes. El cliente y sus solicitudes NO
              se borran. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                void handleDelete();
              }}
            >
              {deleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Sí, eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}
