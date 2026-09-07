"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Check, CircleArrowUp, Eraser, Trash2, UserRound } from "lucide-react";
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
          "flex w-full max-w-full items-start gap-3 overflow-hidden px-3 py-3 text-left transition-colors",
          "border-b border-border/70",
          isActive ? "bg-accent" : "bg-background hover:bg-muted/60"
        )}
      >
        <ContactAvatar name={title} className="mt-0.5" />

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span
              className={cn(
                "min-w-0 truncate text-sm",
                isUnread && !isActive ? "font-semibold text-foreground" : "font-medium text-foreground"
              )}
            >
              {title}
            </span>
            <span
              className={cn(
                "shrink-0 text-[11px] tabular-nums text-muted-foreground",
                isUnread && !isActive && "font-medium text-primary"
              )}
            >
              {formatListTime(contact.lastMessageAt)}
            </span>
          </div>

          <p className="mt-0.5 truncate text-xs text-muted-foreground">{contact.lastMessage}</p>

          <div className="mt-1.5 flex min-w-0 items-center gap-1.5">
            {contact.needsHuman ? (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700"
                title={contact.escalationReason ?? "Conversación escalada"}
              >
                <CircleArrowUp className="h-3 w-3" />
                Escalado
              </span>
            ) : null}
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[11px]",
                contact.botMuted ? "text-amber-700" : "text-muted-foreground"
              )}
              title={contact.botMuted ? "Atención humana" : "Bot activo"}
            >
              {contact.botMuted ? (
                <UserRound className="h-3 w-3" />
              ) : (
                <Bot className="h-3 w-3" />
              )}
              {contact.botMuted ? "Humano" : "Bot"}
            </span>
            {!contact.needsHuman && stage ? (
              <span className="truncate text-[11px] text-muted-foreground">{stage.label}</span>
            ) : null}
            {labels.slice(0, 2).map((label) => (
              <span
                key={label}
                className={cn(
                  "max-w-24 truncate rounded-md px-1.5 py-px text-[10px]",
                  labelChipClass(label, labelColorByName.get(label))
                )}
              >
                {label}
              </span>
            ))}
            {labels.length > 2 ? (
              <span className="text-[10px] text-muted-foreground">+{labels.length - 2}</span>
            ) : null}
          </div>
        </div>

        {isUnread && !isActive ? (
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
        ) : null}
      </button>

      {menu ? (
        <div
          ref={menuRef}
          className="fixed z-50 w-56 rounded-lg border border-border bg-popover p-1 shadow-md"
          style={{ left: menu.x, top: menu.y }}
        >
          <p className="px-2 py-1.5 text-[11px] font-medium text-muted-foreground">
            Etiquetas
          </p>
          {catalogLabels.length === 0 ? (
            <p className="px-2 py-2 text-xs text-muted-foreground">
              Crea una etiqueta con el botón Etiquetas.
            </p>
          ) : (
            catalogLabels.map((label) => {
              const checked = labels.includes(label.name);
              return (
                <button
                  key={label._id}
                  type="button"
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                  onClick={() => {
                    onToggleLabel(label.name);
                    setMenu(null);
                  }}
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 items-center justify-center rounded-sm border",
                      checked ? "border-primary bg-primary text-primary-foreground" : "border-border"
                    )}
                  >
                    {checked ? <Check className="h-3 w-3" /> : null}
                  </span>
                  <span className="min-w-0 truncate">{label.name}</span>
                </button>
              );
            })
          )}
          <div className="my-1 h-px bg-border" />
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
            onClick={() => {
              setMenu(null);
              onClear();
            }}
          >
            <Eraser className="h-4 w-4 text-muted-foreground" />
            Vaciar mensajes
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-destructive hover:bg-destructive/10"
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
