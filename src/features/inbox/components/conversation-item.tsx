"use client";

import { useEffect, useRef, useState } from "react";
import type { Id } from "@convex/_generated/dataModel";
import {
  Bot,
  Check,
  CheckCheck,
  CircleArrowUp,
  Eraser,
  Trash2,
  UserCheck,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatListTime, formatPhoneDisplay } from "../utils/format";
import { ContactAvatar } from "./contact-avatar";
import { labelChipClass, PIPELINE_STAGE_META } from "../utils/labels";

export type ContactRow = {
  contactId: string;
  customerName?: string | null;
  displayName?: string | null;
  resolvedName?: string | null;
  labels?: string[];
  pipelineStage?: "visitante" | "en_proceso" | "solicitud";
  lastMessageAt: number;
  lastMessage: string;
  lastDirection: "INBOUND" | "OUTBOUND";
  botMuted?: boolean;
  needsHuman?: boolean;
  escalationReason?: string | null;
  assignedUserId?: Id<"users"> | null;
  assignedUserName?: string | null;
};

export function contactTitle(c: ContactRow) {
  return (
    c.resolvedName?.trim() ||
    c.displayName?.trim() ||
    c.customerName?.trim() ||
    formatPhoneDisplay(c.contactId)
  );
}

type CatalogLabel = { _id: string; name: string; color?: string | null };

export function ConversationItem({
  contact,
  isActive,
  labelColorByName,
  catalogLabels,
  onClick,
  onToggleLabel,
  onClear,
  onDelete,
}: {
  contact: ContactRow;
  isActive: boolean;
  labelColorByName: Map<string, string | null | undefined>;
  catalogLabels: CatalogLabel[];
  onClick: () => void;
  onToggleLabel: (label: string) => void;
  onClear: () => void;
  onDelete: () => void;
}) {
  const title = contactTitle(contact);
  const isUnread = contact.lastDirection === "INBOUND";
  const stage = contact.pipelineStage ? PIPELINE_STAGE_META[contact.pipelineStage] : null;
  const labels = contact.labels ?? [];
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenu(null);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(null);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        onContextMenu={(event) => {
          event.preventDefault();
          setMenu({ x: event.clientX, y: event.clientY });
        }}
        className={cn(
          "relative flex w-full max-w-full items-start gap-3 overflow-hidden px-3.5 py-3 text-left transition-colors cursor-pointer",
          "border-b border-slate-100",
          isActive
            ? "bg-[#F0F2F5] border-l-[3px] border-l-[#00A884]"
            : "bg-white hover:bg-[#F5F6F6]"
        )}
      >
        <ContactAvatar name={title} className="mt-0.5" />

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span
              className={cn(
                "min-w-0 truncate text-sm text-[#111B21]",
                isUnread && !isActive ? "font-semibold" : "font-medium"
              )}
            >
              {title}
            </span>
            <span
              className={cn(
                "shrink-0 text-[11px] tabular-nums",
                isUnread && !isActive
                  ? "font-semibold text-[#00A884]"
                  : "text-[#667781]"
              )}
            >
              {formatListTime(contact.lastMessageAt)}
            </span>
          </div>

          <div className="mt-0.5 flex items-center gap-1 text-xs text-[#667781]">
            {contact.lastDirection === "OUTBOUND" ? (
              <CheckCheck className="h-3.5 w-3.5 shrink-0 text-[#53BDEB]" />
            ) : null}
            <p className="min-w-0 flex-1 truncate">
              {contact.lastMessage || "Sin mensajes"}
            </p>
            {isUnread && !isActive ? (
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#25D366]" />
            ) : null}
          </div>

          <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-1.5">
            {contact.needsHuman ? (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-1.5 py-px text-[10px] font-semibold text-amber-700"
                title={contact.escalationReason ?? "Conversación escalada"}
              >
                <CircleArrowUp className="h-2.5 w-2.5" />
                Escalado
              </span>
            ) : null}
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-1.5 py-px text-[10px] font-medium",
                contact.botMuted
                  ? "border border-sky-200 bg-sky-50 text-sky-700"
                  : "border border-emerald-200 bg-emerald-50 text-emerald-700"
              )}
              title={contact.botMuted ? "Atención humana" : "Bot activo"}
            >
              {contact.botMuted ? (
                <UserRound className="h-2.5 w-2.5" />
              ) : (
                <Bot className="h-2.5 w-2.5" />
              )}
              {contact.botMuted ? "Humano" : "Bot"}
            </span>
            {contact.assignedUserName ? (
              <span
                className="inline-flex max-w-24 items-center gap-1 truncate rounded-full border border-indigo-200 bg-indigo-50 px-1.5 py-px text-[10px] font-medium text-indigo-700"
                title={`Asignado a ${contact.assignedUserName}`}
              >
                <UserCheck className="h-2.5 w-2.5 shrink-0" />
                <span className="truncate">{contact.assignedUserName}</span>
              </span>
            ) : null}
            {!contact.needsHuman && !contact.assignedUserName && stage ? (
              <span className="truncate text-[10px] text-slate-400">{stage.label}</span>
            ) : null}
            {labels.slice(0, 2).map((label) => (
              <span
                key={label}
                className={cn(
                  "max-w-20 truncate rounded-md px-1.5 py-px text-[10px] font-medium",
                  labelChipClass(label, labelColorByName.get(label))
                )}
              >
                {label}
              </span>
            ))}
            {labels.length > 2 ? (
              <span className="text-[10px] text-slate-400">+{labels.length - 2}</span>
            ) : null}
          </div>
        </div>
      </button>

      {menu ? (
        <div
          ref={menuRef}
          className="fixed z-50 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
          style={{ left: menu.x, top: menu.y }}
        >
          <p className="px-2 py-1.5 text-[11px] font-semibold text-slate-500">
            Etiquetas
          </p>
          {catalogLabels.length === 0 ? (
            <p className="px-2 py-2 text-xs text-slate-400">
              Crea una etiqueta con el botón Etiquetas.
            </p>
          ) : (
            catalogLabels.map((label) => {
              const checked = labels.includes(label.name);
              return (
                <button
                  key={label._id}
                  type="button"
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100 cursor-pointer"
                  onClick={() => {
                    onToggleLabel(label.name);
                    setMenu(null);
                  }}
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 items-center justify-center rounded-sm border",
                      checked ? "border-sky-600 bg-sky-600 text-white" : "border-slate-300"
                    )}
                  >
                    {checked ? <Check className="h-3 w-3" /> : null}
                  </span>
                  <span className="min-w-0 truncate">{label.name}</span>
                </button>
              );
            })
          )}
          <div className="my-1 h-px bg-slate-100" />
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100 cursor-pointer"
            onClick={() => {
              setMenu(null);
              onClear();
            }}
          >
            <Eraser className="h-4 w-4 text-slate-500" />
            Vaciar mensajes
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-rose-600 hover:bg-rose-50 cursor-pointer"
            onClick={() => {
              setMenu(null);
              onDelete();
            }}
          >
            <Trash2 className="h-4 w-4" />
            Eliminar conversación
          </button>
        </div>
      ) : null}
    </>
  );
}
