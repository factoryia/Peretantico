"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  CheckCheck,
  ChevronDown,
  Clock,
  Copy,
  FileText,
  Mic,
  Reply,
  SmilePlus,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "sonner";

export const MESSAGE_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"] as const;

export type ChatMessage = {
  _id: string;
  direction: "INBOUND" | "OUTBOUND";
  content: string;
  mediaUrl?: string | null;
  mediaType?: "image" | "video" | "audio" | "document" | null;
  createdAt: number;
  replyToMessageId?: string;
  reactions?: Array<{ emoji: string; createdAt: number }>;
};

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatFullDateTime(ts: number) {
  return new Date(ts).toLocaleString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ChatMessageBubble({
  message,
  replyPreview,
  onReply,
  onReact,
}: {
  message: ChatMessage;
  replyPreview?: string | null;
  onReply?: (message: ChatMessage) => void;
  onReact?: (message: ChatMessage, emoji: string) => void;
}) {
  const isOut = message.direction === "OUTBOUND";
  const mediaUrl = message.mediaUrl?.trim() || null;
  const mediaType = message.mediaType;
  const text = message.content?.trim() ?? "";
  const reactions = message.reactions ?? [];
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contextMenu) return;
    const close = (event: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(event.target as Node)) {
        setContextMenu(null);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [contextMenu]);

  async function handleCopyText() {
    const valueToCopy = text || mediaUrl;
    if (!valueToCopy) return;
    try {
      await navigator.clipboard.writeText(valueToCopy);
      toast.success("Mensaje copiado");
    } catch {
      toast.error("No se pudo copiar el mensaje");
    }
  }

  return (
    <div
      className={cn(
        "flex",
        reactions.length > 0 ? "mb-4" : "mb-1.5",
        isOut ? "justify-end" : "justify-start"
      )}
    >
      <div
        className={cn(
          "group relative flex w-fit max-w-[78%] items-center gap-1.5 md:max-w-[68%]",
          isOut ? "flex-row-reverse" : "flex-row"
        )}
        onContextMenu={(event) => {
          event.preventDefault();
          setContextMenu({ x: event.clientX, y: event.clientY });
        }}
      >
        {/* Bubble */}
        <div
          className={cn(
            "relative min-w-[96px] rounded-xl px-3 py-2 text-[14px] shadow-[0_1px_1.5px_rgba(11,20,26,0.13)]",
            isOut
              ? "rounded-tr-xs bg-[#D9FDD3] text-[#111B21]"
              : "rounded-tl-xs bg-white text-[#111B21]"
          )}
        >
          {/* WhatsApp-style top-right dropdown chevron */}
          <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Opciones del mensaje"
                className={cn(
                  "absolute top-1 right-1 z-10 flex h-6 w-6 items-center justify-center rounded-full transition-opacity cursor-pointer",
                  isOut
                    ? "bg-gradient-to-l from-[#D9FDD3] via-[#D9FDD3]/95 to-transparent text-[#54656F] hover:text-[#111B21]"
                    : "bg-gradient-to-l from-white via-white/95 to-transparent text-[#54656F] hover:text-[#111B21]",
                  dropdownOpen
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100 focus:opacity-100"
                )}
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align={isOut ? "end" : "start"}
              className="w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
            >
              <div className="flex items-center justify-between gap-0.5 px-1 py-1">
                {MESSAGE_REACTIONS.map((emoji) => {
                  const active = reactions.some((r) => r.emoji === emoji);
                  return (
                    <button
                      key={emoji}
                      type="button"
                      className={cn(
                        "flex h-7 w-7 items-center justify-center rounded-full text-base transition-transform hover:scale-125 hover:bg-slate-100 cursor-pointer",
                        active && "bg-emerald-100 ring-1 ring-emerald-300"
                      )}
                      onClick={() => {
                        onReact?.(message, emoji);
                        setDropdownOpen(false);
                      }}
                    >
                      {emoji}
                    </button>
                  );
                })}
              </div>
              <DropdownMenuSeparator className="my-1 bg-slate-100" />
              <DropdownMenuItem
                className="rounded-lg cursor-pointer"
                onClick={() => onReply?.(message)}
              >
                <Reply className="mr-2 h-4 w-4 text-slate-500" />
                Responder
              </DropdownMenuItem>
              {text || mediaUrl ? (
                <DropdownMenuItem
                  className="rounded-lg cursor-pointer"
                  onClick={() => void handleCopyText()}
                >
                  <Copy className="mr-2 h-4 w-4 text-slate-500" />
                  Copiar mensaje
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuSeparator className="my-1 bg-slate-100" />
              <div className="flex items-center gap-2 px-2 py-1 text-[11px] text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                <span>{formatFullDateTime(message.createdAt)}</span>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {replyPreview ? (
            <div
              className={cn(
                "mb-1.5 rounded-lg border-l-[3px] px-2.5 py-1.5 text-xs",
                isOut
                  ? "border-[#06CF9C] bg-black/[0.05] text-[#54656F]"
                  : "border-[#0284C7] bg-slate-100/90 text-slate-600"
              )}
            >
              <p className="line-clamp-2">{replyPreview}</p>
            </div>
          ) : null}

          {mediaType === "image" && mediaUrl ? (
            <a href={mediaUrl} target="_blank" rel="noreferrer" className="-mx-1 mb-1.5 block">
              <img
                src={mediaUrl}
                alt="Imagen"
                className="max-h-64 w-full rounded-lg object-cover"
              />
            </a>
          ) : null}

          {mediaType === "audio" && mediaUrl ? (
            <div className="mb-1 flex items-center gap-2 py-1 pr-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#00A884] text-white">
                <Mic className="h-4 w-4" />
              </div>
              <audio controls src={mediaUrl} className="h-9 max-w-48" preload="metadata" />
            </div>
          ) : null}

          {mediaType === "document" && mediaUrl ? (
            <a
              href={mediaUrl}
              target="_blank"
              rel="noreferrer"
              className={cn(
                "mb-1.5 flex items-center gap-2.5 rounded-lg px-3 py-2.5 transition-colors",
                isOut
                  ? "bg-black/[0.05] hover:bg-black/[0.08]"
                  : "bg-slate-100 hover:bg-slate-200/70"
              )}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0A4A73] text-white">
                <FileText className="h-4 w-4" />
              </div>
              <span className="text-xs font-medium text-slate-800 underline underline-offset-2">
                Abrir documento
              </span>
            </a>
          ) : null}

          {mediaType === "video" && mediaUrl ? (
            <video
              controls
              src={mediaUrl}
              className="mb-1.5 max-h-56 w-full rounded-lg"
              preload="metadata"
            />
          ) : null}

          {mediaUrl && !mediaType ? (
            <a
              href={mediaUrl}
              target="_blank"
              rel="noreferrer"
              className="mb-1 block text-xs font-medium text-sky-700 underline"
            >
              Ver archivo
            </a>
          ) : null}

          <div className="flex flex-wrap items-end gap-x-2.5 gap-y-0.5 pr-3">
            {text ? (
              <p className="min-w-0 wrap-break-word whitespace-pre-wrap leading-[1.45]">
                {text}
              </p>
            ) : null}
            <span
              className={cn(
                "ml-auto inline-flex shrink-0 select-none items-center gap-1 pt-0.5 text-[10.5px] leading-none tabular-nums text-[#667781]"
              )}
            >
              {formatTime(message.createdAt)}
              {isOut ? (
                <CheckCheck className="h-3.5 w-3.5 text-[#53BDEB]" aria-hidden />
              ) : null}
            </span>
          </div>

          {/* Reaction pills hanging on bottom edge (WhatsApp style) */}
          {reactions.length > 0 ? (
            <div
              className={cn(
                "absolute -bottom-3 z-10 flex items-center gap-0.5 rounded-full border border-slate-200 bg-white px-1.5 py-0.5 shadow-sm",
                isOut ? "right-2" : "left-2"
              )}
            >
              {reactions.map((reaction) => (
                <button
                  key={reaction.emoji}
                  type="button"
                  title="Quitar o cambiar reacción"
                  className="text-xs leading-none transition-transform hover:scale-125 cursor-pointer"
                  onClick={() => onReact?.(message, reaction.emoji)}
                >
                  {reaction.emoji}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Side WhatsApp quick-react button */}
        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Reaccionar al mensaje"
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow-xs ring-1 ring-black/[0.06] transition-opacity hover:bg-white hover:text-slate-800 cursor-pointer",
                pickerOpen
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100 focus:opacity-100"
              )}
            >
              <SmilePlus className="h-4 w-4" />
            </button>
          </PopoverTrigger>
          <PopoverContent
            side="top"
            align="center"
            className="w-auto rounded-full border border-slate-200 bg-white px-2 py-1 shadow-lg"
          >
            <div className="flex items-center gap-1">
              {MESSAGE_REACTIONS.map((emoji) => {
                const active = reactions.some((r) => r.emoji === emoji);
                return (
                  <button
                    key={emoji}
                    type="button"
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full text-lg transition-transform hover:scale-125 hover:bg-slate-100 cursor-pointer",
                      active && "bg-emerald-100 ring-1 ring-emerald-300"
                    )}
                    onClick={() => {
                      onReact?.(message, emoji);
                      setPickerOpen(false);
                    }}
                  >
                    {emoji}
                  </button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>

        {/* Right-click context menu */}
        {contextMenu ? (
          <div
            ref={contextMenuRef}
            className="fixed z-50 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <div className="flex items-center justify-between gap-0.5 px-1 py-1">
              {MESSAGE_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-base transition-transform hover:scale-125 hover:bg-slate-100 cursor-pointer"
                  onClick={() => {
                    onReact?.(message, emoji);
                    setContextMenu(null);
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <div className="my-1 h-px bg-slate-100" />
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100 cursor-pointer"
              onClick={() => {
                onReply?.(message);
                setContextMenu(null);
              }}
            >
              <Reply className="h-4 w-4 text-slate-500" />
              Responder
            </button>
            {text || mediaUrl ? (
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100 cursor-pointer"
                onClick={() => {
                  void handleCopyText();
                  setContextMenu(null);
                }}
              >
                <Copy className="h-4 w-4 text-slate-500" />
                Copiar mensaje
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
