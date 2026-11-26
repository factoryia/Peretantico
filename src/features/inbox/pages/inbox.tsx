"use client";

import { useEffect, useMemo, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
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
import {
  ArrowLeft,
  CircleArrowUp,
  Loader2,
  MessageSquare,
  PlayCircle,
  Search,
  Trash2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import { ChatComposer } from "../components/chat-composer";
import { ChatMessageList } from "../components/chat-message-list";
import { ChatHeader, type AssignableUser } from "../components/chat-header";
import type { ChatMessage } from "../components/chat-message-bubble";
import {
  ConversationItem,
  contactTitle,
  type ContactRow,
} from "../components/conversation-item";
import {
  useReadConversations,
  PIPELINE_FILTERS,
  ATTENTION_FILTERS,
  isPipelineFilter,
  RESERVED_LABEL_NAMES,
  type ConversationFilterId,
} from "../hooks/use-conversation-labels";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatPhoneDisplay } from "../utils/format";
import { InboxLabelsPanel } from "../components/inbox-labels-panel";
import { ContactAvatar } from "../components/contact-avatar";

/* ─── helpers ─────────────────────────────────────────────── */

function formatMessageTimeLong(ts: number) {
  return new Date(ts).toLocaleString("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function matchesClientFilter(contact: ContactRow, filter: ConversationFilterId): boolean {
  if (filter === "all") return true;
  if (filter === "needsHuman") return contact.needsHuman === true;
  if (filter === "bot") return !contact.botMuted;
  if (filter === "agent") return contact.botMuted === true;
  return true;
}

/* ─── Sidebar ─────────────────────────────────────────────── */

function ConversationSidebar({
  contacts,
  selectedContactId,
  isLoading,
  search,
  onSearchChange,
  activeStateFilter,
  onStateFilterChange,
  activeLabelFilter,
  onLabelFilterChange,
  catalogLabels,
  onCreateLabel,
  onUpdateLabel,
  onDeleteLabel,
  labelColorByName,
  onSelect,
  onToggleLabel,
  onClearConversation,
  onDeleteConversation,
  onDeleteEmpty,
  emptyCount,
  totalCount,
}: {
  contacts: ContactRow[];
  selectedContactId: string | null;
  isLoading: boolean;
  search: string;
  onSearchChange: (v: string) => void;
  activeStateFilter: ConversationFilterId;
  onStateFilterChange: (f: ConversationFilterId) => void;
  activeLabelFilter: string;
  onLabelFilterChange: (label: string) => void;
  catalogLabels: Array<{ _id: string; name: string; color?: string | null; conversationCount?: number }>;
  labelColorByName: Map<string, string | null | undefined>;
  onCreateLabel: (name: string, color?: string) => Promise<boolean>;
  onUpdateLabel: (args: {
    id: Id<"inboxLabels">;
    name?: string;
    color?: string;
  }) => Promise<void>;
  onDeleteLabel: (id: Id<"inboxLabels">) => Promise<void>;
  onSelect: (id: string) => void;
  onToggleLabel: (contactId: string, label: string) => void;
  onClearConversation: (contact: ContactRow) => void;
  onDeleteConversation: (contact: ContactRow) => void;
  onDeleteEmpty: () => void;
  emptyCount: number;
  totalCount: number;
}) {
  const extraFilter = ATTENTION_FILTERS.find((filter) => filter.id === activeStateFilter);

  return (
    <aside className="flex h-full w-full min-w-0 flex-col overflow-hidden border-r border-slate-200/80 bg-white md:w-[370px] md:shrink-0">
      {/* Top WhatsApp-style header + search */}
      <div className="shrink-0 space-y-2.5 border-b border-slate-200/80 bg-white px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold tracking-tight text-slate-900">
              Conversaciones
            </h1>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-700 ring-1 ring-emerald-200/80">
              {totalCount}
            </span>
          </div>
          {emptyCount > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 shrink-0 rounded-lg px-2 text-xs text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              onClick={onDeleteEmpty}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Vacías ({emptyCount})
            </Button>
          ) : null}
        </div>

        <div className="relative group">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-[#00A884] transition-colors" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar chat, teléfono o asesor..."
            className="h-9 rounded-xl border-transparent bg-[#F0F2F5] pl-9 pr-3 text-sm text-slate-900 shadow-none placeholder:text-slate-500 hover:border-slate-200 focus-visible:border-[#00A884] focus-visible:bg-white focus-visible:ring-[#00A884]/20"
          />
        </div>

        <div className="flex gap-1 rounded-xl bg-[#F0F2F5] p-1">
          {PIPELINE_FILTERS.map((chip) => {
            const shortLabel =
              chip.id === "visitante"
                ? "Visitante"
                : chip.id === "solicitud"
                  ? "Solicitud"
                  : chip.label;
            const isActive = extraFilter == null && activeStateFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => onStateFilterChange(chip.id)}
                className={cn(
                  "min-w-0 flex-1 truncate rounded-lg px-1.5 py-1.5 text-xs font-medium transition-all cursor-pointer",
                  isActive
                    ? "bg-white text-[#0A4A73] font-semibold shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="min-w-0 flex-1">
            <InboxLabelsPanel
              labels={catalogLabels}
              activeLabelFilter={activeLabelFilter}
              totalConversations={totalCount}
              onSelectLabel={onLabelFilterChange}
              onCreateLabel={onCreateLabel}
              onUpdateLabel={onUpdateLabel}
              onDeleteLabel={onDeleteLabel}
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={cn(
                  "h-8 rounded-lg px-2.5 text-xs font-medium",
                  extraFilter && "border-emerald-200 bg-emerald-50 text-emerald-700"
                )}
              >
                {extraFilter?.label ?? "Más filtros"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-xl">
              {extraFilter ? (
                <DropdownMenuItem onClick={() => onStateFilterChange("all")}>
                  Ver todas
                </DropdownMenuItem>
              ) : null}
              {ATTENTION_FILTERS.map((filter) => (
                <DropdownMenuItem
                  key={filter.id}
                  onClick={() => onStateFilterChange(filter.id)}
                >
                  {filter.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-white">
        {isLoading ? (
          <div>
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 border-b border-slate-100 px-3.5 py-3 animate-pulse"
              >
                <div className="h-10 w-10 rounded-full bg-slate-200/80" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-3 w-2/3 rounded bg-slate-200/80" />
                  <div className="h-2.5 w-full rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : contacts.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
              <MessageSquare className="h-5 w-5 text-slate-400" />
            </div>
            <p className="text-sm font-semibold text-slate-800">Sin conversaciones</p>
            <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-slate-500">
              Los mensajes de WhatsApp aparecen aquí aunque el cliente no complete una solicitud.
            </p>
          </div>
        ) : (
          contacts.map((c) => (
            <ConversationItem
              key={c.contactId}
              contact={c}
              isActive={c.contactId === selectedContactId}
              labelColorByName={labelColorByName}
              catalogLabels={catalogLabels}
              onClick={() => onSelect(c.contactId)}
              onToggleLabel={(label) => onToggleLabel(c.contactId, label)}
              onClear={() => onClearConversation(c)}
              onDelete={() => onDeleteConversation(c)}
            />
          ))
        )}
      </div>
    </aside>
  );
}

/* ─── ChatArea ────────────────────────────────────────────── */

function ChatArea({
  selectedContactId,
  activeContact,
  botMuted,
  botMutedUntil,
  assignableUsers,
  onToggleBot,
  onEscalateToHuman,
  onResolveEscalation,
  onAssignUser,
  catalogLabels,
  onAddLabel,
  onSend,
  onConversationDeleted,
}: {
  selectedContactId: string | null;
  activeContact: ContactRow | null;
  botMuted: boolean;
  botMutedUntil: string | null;
  assignableUsers: AssignableUser[];
  onToggleBot: () => void;
  onEscalateToHuman: () => void;
  onResolveEscalation: (reactivateBot: boolean) => void;
  onAssignUser: (userId: Id<"users"> | null) => void;
  catalogLabels: Array<{ _id: string; name: string; color?: string | null }>;
  onAddLabel: (name: string) => Promise<boolean>;
  onSend: (args: {
    content?: string;
    mediaStorageId?: Id<"_storage">;
    mediaType?: "image" | "video" | "audio" | "document";
    filename?: string;
    replyToMessageId?: Id<"ycloudMessages">;
  }) => Promise<void>;
  onConversationDeleted: () => void;
}) {
  const [replyState, setReplyState] = useState<{
    contactId: string;
    message: ChatMessage;
  } | null>(null);
  const replyTo =
    replyState && replyState.contactId === selectedContactId
      ? replyState.message
      : null;
  const reactToMessage = useMutation(api.ycloudState.reactToMessage);
  const messages = useQuery(
    api.ycloudState.listMessagesByContact,
    selectedContactId ? { contactId: selectedContactId, limit: 300 } : "skip"
  );

  if (!selectedContactId || !activeContact) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-[#F0F2F5] border-b-[6px] border-b-[#00A884]">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white shadow-md ring-1 ring-slate-200/80">
          <img src="/logo.png" alt="Pere Tántico" className="h-12 w-12 object-contain" />
        </div>
        <div className="max-w-sm text-center px-4">
          <p className="text-lg font-semibold tracking-tight text-slate-900">
            Pere Tántico WhatsApp
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            Selecciona una conversación para responder mensajes, reaccionar, asignar a un asesor o gestionar el bot.
          </p>
        </div>
      </div>
    );
  }

  const title = contactTitle(activeContact);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#EFEAE2]">
      <ChatHeader
        contactId={selectedContactId}
        title={title}
        phone={formatPhoneDisplay(activeContact.contactId)}
        whatsappName={activeContact.customerName}
        resolvedName={activeContact.resolvedName ?? activeContact.displayName}
        labels={activeContact.labels ?? []}
        catalogLabels={catalogLabels}
        pipelineStage={activeContact.pipelineStage}
        botMuted={botMuted}
        botMutedUntil={botMutedUntil}
        needsHuman={activeContact.needsHuman}
        assignedUserId={activeContact.assignedUserId ?? null}
        assignedUserName={activeContact.assignedUserName ?? null}
        assignableUsers={assignableUsers}
        onToggleBot={onToggleBot}
        onEscalateToHuman={onEscalateToHuman}
        onResolveEscalation={onResolveEscalation}
        onAssignUser={onAssignUser}
        onAddLabel={onAddLabel}
        onDeleted={onConversationDeleted}
      />

      {activeContact.needsHuman ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <CircleArrowUp className="h-4 w-4 shrink-0 text-amber-600" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-amber-900">
                Conversación escalada a atención humana
              </p>
              <p className="truncate text-xs text-amber-700">
                {activeContact.escalationReason ??
                  "El bot está pausado mientras un asesor atiende al cliente."}
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 gap-1.5 rounded-lg border-emerald-300 bg-white px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
            onClick={() => onResolveEscalation(true)}
          >
            <PlayCircle className="h-3.5 w-3.5" />
            Resolver y activar bot
          </Button>
        </div>
      ) : null}

      <ChatMessageList
        messages={(messages ?? []) as ChatMessage[]}
        onReply={(message) =>
          selectedContactId && setReplyState({ contactId: selectedContactId, message })
        }
        onReact={(message, emoji) => {
          void reactToMessage({
            messageId: message._id as Id<"ycloudMessages">,
            emoji,
          });
        }}
      />
      <ChatComposer
        contactId={selectedContactId}
        replyTo={
          replyTo
            ? { id: replyTo._id, content: replyTo.content || "Mensaje" }
            : null
        }
        onClearReply={() => setReplyState(null)}
        onSend={onSend}
      />
    </div>
  );
}

/* ─── Page ────────────────────────────────────────────────── */

export function InboxPage() {
  const isMobile = useIsMobile();
  const [search, setSearch] = useState("");
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [showChat, setShowChat] = useState(false);
  const [activeStateFilter, setActiveStateFilter] = useState<ConversationFilterId>("all");
  const [activeLabelFilter, setActiveLabelFilter] = useState<string>("all");

  const { markRead } = useReadConversations();
  const addInboxLabel = useMutation(api.conversationState.addInboxLabel);
  const updateInboxLabel = useMutation(api.conversationState.updateInboxLabel);
  const deleteInboxLabel = useMutation(api.conversationState.deleteInboxLabel);
  const updateContactInbox = useMutation(api.conversationState.updateContactInbox);
  const clearConversation = useMutation(api.conversationState.clearConversationForContact);
  const deleteConversation = useMutation(api.conversationState.deleteConversationForContact);
  const deleteEmptyConversations = useMutation(api.conversationState.deleteEmptyConversations);
  const assignConversation = useMutation(api.conversationState.assignConversation);
  const setHumanEscalation = useMutation(api.conversationState.setHumanEscalation);
  const rawCatalogLabels = useQuery(api.conversationState.listInboxLabels);
  const catalogLabels = useMemo(() => rawCatalogLabels ?? [], [rawCatalogLabels]);
  const assignableUsers = (useQuery(api.conversationState.listAssignableUsers) ?? []) as AssignableUser[];

  const [pendingAction, setPendingAction] = useState<
    | { type: "clear"; contact: ContactRow }
    | { type: "delete"; contact: ContactRow }
    | { type: "deleteEmpty" }
    | null
  >(null);
  const [actionBusy, setActionBusy] = useState(false);

  const labelColorByName = useMemo(() => {
    const map = new Map<string, string | null | undefined>();
    for (const label of catalogLabels) {
      map.set(label.name, label.color);
    }
    return map;
  }, [catalogLabels]);

  const listArgs = useMemo(() => {
    const base: {
      limit: number;
      search?: string;
      pipelineStage?: "visitante" | "en_proceso" | "solicitud";
      label?: string;
    } = { limit: 80 };
    if (search.trim()) base.search = search.trim();
    if (isPipelineFilter(activeStateFilter)) base.pipelineStage = activeStateFilter;
    if (activeLabelFilter !== "all") base.label = activeLabelFilter;
    return base;
  }, [search, activeStateFilter, activeLabelFilter]);

  const contacts = useQuery(api.conversationState.listContacts, listArgs);
  const sendManualMessage = useAction(api.ycloudBot.sendManualMessage);
  const setHandoff = useMutation(api.ycloudState.setHandoff);
  const handoff = useQuery(
    api.ycloudState.getHandoff,
    selectedContactId ? { contactId: selectedContactId } : "skip"
  );

  const filteredContacts = useMemo(() => {
    const list = (contacts ?? []) as ContactRow[];
    return list.filter((c) => matchesClientFilter(c, activeStateFilter));
  }, [contacts, activeStateFilter]);

  const activeContact = useMemo(
    () =>
      filteredContacts.find((c) => c.contactId === selectedContactId) ??
      ((contacts ?? []) as ContactRow[]).find((c) => c.contactId === selectedContactId) ??
      null,
    [filteredContacts, contacts, selectedContactId]
  );

  useEffect(() => {
    if (!selectedContactId && filteredContacts.length) {
      setSelectedContactId(filteredContacts[0].contactId);
    }
  }, [filteredContacts, selectedContactId]);

  useEffect(() => {
    if (selectedContactId) markRead(selectedContactId);
  }, [selectedContactId, markRead]);

  const botMuted = handoff?.effectiveMuted === true;
  const botMutedUntil =
    handoff?.mutedUntil && botMuted ? formatMessageTimeLong(handoff.mutedUntil) : null;

  async function handleAddLabel(name: string, color?: string): Promise<boolean> {
    const trimmed = name.trim();
    if (!trimmed) return false;
    if (RESERVED_LABEL_NAMES.has(trimmed.toLowerCase())) return false;
    if (catalogLabels.some((l) => l.name.toLowerCase() === trimmed.toLowerCase())) return true;
    try {
      await addInboxLabel({ name: trimmed, color });
      return true;
    } catch {
      return false;
    }
  }

  async function handleUpdateLabel(args: {
    id: Id<"inboxLabels">;
    name?: string;
    color?: string;
  }) {
    try {
      await updateInboxLabel(args);
      if (args.name && activeLabelFilter === catalogLabels.find((l) => l._id === args.id)?.name) {
        setActiveLabelFilter(args.name);
      }
      toast.success("Etiqueta actualizada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo actualizar la etiqueta");
      throw err;
    }
  }

  async function handleDeleteLabel(id: Id<"inboxLabels">) {
    const removed = catalogLabels.find((l) => l._id === id);
    try {
      await deleteInboxLabel({ id });
      if (removed && activeLabelFilter === removed.name) {
        setActiveLabelFilter("all");
      }
      toast.success("Etiqueta eliminada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo eliminar la etiqueta");
      throw err;
    }
  }

  async function handleCreateLabel(name: string, color?: string): Promise<boolean> {
    const ok = await handleAddLabel(name, color);
    if (ok) toast.success("Etiqueta creada");
    else toast.error("Etiqueta vacía, duplicada o reservada");
    return ok;
  }

  async function handleToggleLabel(contactId: string, label: string) {
    const contact =
      filteredContacts.find((row) => row.contactId === contactId) ??
      ((contacts ?? []) as ContactRow[]).find((row) => row.contactId === contactId);
    const current = contact?.labels ?? [];
    const next = current.includes(label)
      ? current.filter((item) => item !== label)
      : [...current, label];
    try {
      await updateContactInbox({ contactId, labels: next });
      toast.success(
        next.includes(label) ? `Etiqueta "${label}" asignada` : `Etiqueta "${label}" quitada`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo actualizar la etiqueta");
    }
  }

  async function handleSend(args: {
    content?: string;
    mediaStorageId?: Id<"_storage">;
    mediaType?: "image" | "video" | "audio" | "document";
    filename?: string;
    replyToMessageId?: Id<"ycloudMessages">;
  }) {
    if (!selectedContactId) return;
    try {
      await sendManualMessage({
        contactId: selectedContactId,
        content: args.content,
        mediaStorageId: args.mediaStorageId,
        mediaType: args.mediaType,
        filename: args.filename,
        replyToMessageId: args.replyToMessageId,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo enviar el mensaje.");
      throw err;
    }
  }

  const emptyCount = useMemo(
    () => filteredContacts.filter((contact) => !contact.lastMessage?.trim()).length,
    [filteredContacts]
  );

  async function handleConfirmPendingAction() {
    if (!pendingAction) return;
    setActionBusy(true);
    try {
      if (pendingAction.type === "clear") {
        await clearConversation({ contactId: pendingAction.contact.contactId });
        toast.success("Mensajes eliminados");
      } else if (pendingAction.type === "delete") {
        const contactId = pendingAction.contact.contactId;
        await deleteConversation({ contactId });
        if (selectedContactId === contactId) {
          setSelectedContactId(null);
          setShowChat(false);
        }
        toast.success("Conversación eliminada");
      } else {
        const selectedWasEmpty = !activeContact?.lastMessage?.trim();
        const result = await deleteEmptyConversations({});
        if (selectedWasEmpty) {
          setSelectedContactId(null);
          setShowChat(false);
        }
        toast.success(
          result.remaining > 0
            ? `Se eliminaron ${result.deleted} vacías. Quedan ${result.remaining}; vuelve a pulsar para seguir.`
            : result.deleted === 1
              ? "Se eliminó 1 conversación vacía"
              : `Se eliminaron ${result.deleted} conversaciones vacías`
        );
      }
      setPendingAction(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo completar la acción");
    } finally {
      setActionBusy(false);
    }
  }

  async function handleToggleBot() {
    if (!selectedContactId) return;
    try {
      if (botMuted) {
        await setHandoff({ contactId: selectedContactId, muted: false });
        toast.success("Bot activado para esta conversación");
      } else {
        await setHandoff({ contactId: selectedContactId, muted: true, durationMs: 7_200_000 });
        toast.success("Bot pausado — ahora respondes tú");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar bot");
    }
  }

  async function handleEscalateToHuman() {
    if (!selectedContactId) return;
    try {
      await setHumanEscalation({
        contactId: selectedContactId,
        escalated: true,
        reason: "Escalada manualmente a atención humana desde Conversaciones.",
      });
      toast.success("Conversación escalada a humano y bot pausado");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo escalar la conversación");
    }
  }

  async function handleResolveEscalation(reactivateBot: boolean) {
    if (!selectedContactId) return;
    try {
      await setHumanEscalation({
        contactId: selectedContactId,
        escalated: false,
        reactivateBot,
      });
      toast.success(
        reactivateBot
          ? "Escalamiento resuelto y bot activado"
          : "Escalamiento marcado como resuelto"
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo resolver el escalamiento");
    }
  }

  async function handleAssignUser(userId: Id<"users"> | null) {
    if (!selectedContactId) return;
    try {
      const result = await assignConversation({
        contactId: selectedContactId,
        assignedUserId: userId,
      });
      toast.success(
        result.assignedUserName
          ? `Conversación asignada a ${result.assignedUserName}`
          : "Asignación removida"
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo asignar la conversación");
    }
  }

  const sidebar = (
    <ConversationSidebar
      contacts={filteredContacts}
      selectedContactId={selectedContactId}
      isLoading={contacts === undefined}
      search={search}
      onSearchChange={setSearch}
      activeStateFilter={activeStateFilter}
      onStateFilterChange={setActiveStateFilter}
      activeLabelFilter={activeLabelFilter}
      onLabelFilterChange={setActiveLabelFilter}
      catalogLabels={catalogLabels}
      labelColorByName={labelColorByName}
      onCreateLabel={handleCreateLabel}
      onUpdateLabel={handleUpdateLabel}
      onDeleteLabel={handleDeleteLabel}
      onSelect={(id) => {
        setSelectedContactId(id);
        if (isMobile) setShowChat(true);
      }}
      onToggleLabel={handleToggleLabel}
      onClearConversation={(contact) => setPendingAction({ type: "clear", contact })}
      onDeleteConversation={(contact) => setPendingAction({ type: "delete", contact })}
      onDeleteEmpty={() => setPendingAction({ type: "deleteEmpty" })}
      emptyCount={emptyCount}
      totalCount={(contacts ?? []).length}
    />
  );

  const chat = (
    <ChatArea
      selectedContactId={selectedContactId}
      activeContact={activeContact}
      botMuted={botMuted}
      botMutedUntil={botMutedUntil}
      assignableUsers={assignableUsers}
      onToggleBot={() => void handleToggleBot()}
      onEscalateToHuman={() => void handleEscalateToHuman()}
      onResolveEscalation={(reactivateBot) => void handleResolveEscalation(reactivateBot)}
      onAssignUser={(userId) => void handleAssignUser(userId)}
      catalogLabels={catalogLabels}
      onAddLabel={handleAddLabel}
      onSend={handleSend}
      onConversationDeleted={() => setSelectedContactId(null)}
    />
  );

  const confirmDialog = (
    <AlertDialog
      open={pendingAction !== null}
      onOpenChange={(open) => {
        if (!open && !actionBusy) setPendingAction(null);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {pendingAction?.type === "clear"
              ? "¿Vaciar esta conversación?"
              : pendingAction?.type === "deleteEmpty"
                ? "¿Eliminar conversaciones vacías?"
                : "¿Eliminar esta conversación?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {pendingAction?.type === "clear"
              ? `Se borrarán todos los mensajes de ${contactTitle(pendingAction.contact)}. El contacto se queda en la lista.`
              : pendingAction?.type === "deleteEmpty"
                ? `Se eliminarán ${emptyCount} conversación${emptyCount === 1 ? "" : "es"} sin mensajes. El cliente y sus solicitudes no se borran.`
                : pendingAction?.type === "delete"
                  ? `Se borrarán el chat de ${contactTitle(pendingAction.contact)} y todos sus mensajes. El cliente y sus solicitudes no se borran.`
                  : ""}{" "}
            Esta acción no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={actionBusy}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={actionBusy}
            className="bg-red-600 hover:bg-red-700"
            onClick={(event) => {
              event.preventDefault();
              void handleConfirmPendingAction();
            }}
          >
            {actionBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {pendingAction?.type === "clear" ? "Sí, vaciar" : "Sí, eliminar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  if (isMobile) {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden bg-white">
        {confirmDialog}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {!showChat ? (
            sidebar
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 bg-[#F0F2F5] px-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 text-slate-600"
                  onClick={() => setShowChat(false)}
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                {activeContact ? (
                  <>
                    <ContactAvatar
                      name={contactTitle(activeContact)}
                      className="h-8 w-8"
                    />
                    <span className="truncate text-sm font-semibold text-slate-900">
                      {contactTitle(activeContact)}
                    </span>
                  </>
                ) : null}
              </div>
              {chat}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-white">
      {confirmDialog}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {sidebar}
        {chat}
      </div>
    </div>
  );
}
