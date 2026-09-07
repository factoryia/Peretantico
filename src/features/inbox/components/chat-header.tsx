"use client";

import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ContactAvatar } from "./contact-avatar";
import {
  Check,
  Eraser,
  Loader2,
  MoreVertical,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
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
  onToggleBot,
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
  onToggleBot: () => void;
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
    <header className="shrink-0 border-b border-border bg-background px-3 py-2.5 md:px-4">
      <div className="flex items-center gap-3">
        <ContactAvatar name={title} />

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{title}</p>
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <span className="truncate">{phone}</span>
            {stage ? (
              <>
                <span aria-hidden>·</span>
                <span className="shrink-0">{stage.label}</span>
              </>
            ) : null}
            {localLabels.slice(0, 2).map((label) => {
              const catalogColor = catalogLabels.find((item) => item.name === label)?.color;
              return (
                <span
                  key={label}
                  className={cn(
                    "max-w-[100px] truncate rounded-md px-1.5 py-px text-[10px]",
                    labelChipClass(label, catalogColor)
                  )}
                >
                  {label}
                </span>
              );
            })}
            {localLabels.length > 2 ? (
              <span className="shrink-0 text-[10px]">+{localLabels.length - 2}</span>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant={botMuted ? "default" : "outline"}
            size="sm"
            className="h-8 gap-1.5 rounded-lg text-xs"
            title={botMutedUntil ? `Pausado hasta ${botMutedUntil}` : undefined}
            onClick={onToggleBot}
          >
            {botMuted ? <PlayCircle className="h-3.5 w-3.5" /> : <PauseCircle className="h-3.5 w-3.5" />}
            {botMuted ? "Reactivar bot" : "Pausar bot"}
          </Button>
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground"
                aria-label="Opciones del contacto"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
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
                    className="h-8 w-8 shrink-0 text-emerald-600"
                    disabled={saving}
                    onClick={() => void saveDisplayName()}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 shrink-0 text-muted-foreground"
                    onClick={() => setNameDraft(resolvedName ?? "")}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                {whatsappName && whatsappName !== resolvedName ? (
                  <p className="mt-1.5 px-0.5 text-[11px] text-muted-foreground">
                    WhatsApp: {whatsappName}
                  </p>
                ) : null}
              </div>

              <DropdownMenuSeparator />

              <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                Etiquetas
              </DropdownMenuLabel>
              <p className="px-2 pb-1 text-[11px] text-muted-foreground">
                Los estados del sistema no se editan aquí.
              </p>

              {catalogLabels.length === 0 ? (
                <p className="px-2 pb-2 text-xs text-muted-foreground">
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
                    <span className={cn("mr-2 inline-flex rounded-full px-2 py-0.5 text-[10px]", labelChipClass(item.name, item.color))}>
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
                    className="h-8 w-8 shrink-0 text-primary"
                    onClick={() => void handleCreateAndAssign()}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onSelect={(e) => {
                  e.preventDefault();
                  setConfirmClearOpen(true);
                }}
              >
                <Eraser className="mr-2 h-4 w-4" />
                Vaciar mensajes
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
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
