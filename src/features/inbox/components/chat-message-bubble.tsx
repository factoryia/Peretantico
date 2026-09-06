"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { FileText, Mic, Reply } from "lucide-react";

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
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenu(null);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  return (
    <div className={cn("mb-3 flex", isOut ? "justify-end" : "justify-start")}>
      <div
        className="group relative w-fit max-w-[68%]"
        onContextMenu={(event) => {
          event.preventDefault();
          setMenu({ x: event.clientX, y: event.clientY });
        }}
      >
        <div
          className={cn(
            "rounded-2xl px-3 py-2 text-sm",
            isOut
              ? "rounded-br-md bg-primary/10 text-foreground"
              : "rounded-bl-md border border-border bg-background text-foreground"
          )}
        >
          {replyPreview ? (
            <div className="mb-1.5 rounded-md border-l-2 border-primary/50 bg-muted/60 px-2 py-1 text-[11px] text-muted-foreground">
              <p className="line-clamp-2">{replyPreview}</p>
            </div>
          ) : null}

          {mediaType === "image" && mediaUrl ? (
            <a href={mediaUrl} target="_blank" rel="noreferrer" className="-mx-1 mb-1 block">
              <img
                src={mediaUrl}
                alt="Imagen"
                className="max-h-60 w-full rounded-md object-cover"
              />
            </a>
          ) : null}

          {mediaType === "audio" && mediaUrl ? (
            <div className="mb-1 flex items-center gap-2 py-1">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Mic className="h-4 w-4" />
              </div>
              <audio controls src={mediaUrl} className="h-9 max-w-44" preload="metadata" />
            </div>
          ) : null}

          {mediaType === "document" && mediaUrl ? (
            <a
              href={mediaUrl}
              target="_blank"
              rel="noreferrer"
              className="mb-1 flex items-center gap-2.5 rounded-md bg-muted/80 px-3 py-2.5"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <FileText className="h-4 w-4" />
              </div>
              <span className="text-xs font-medium underline underline-offset-2">
                Abrir documento
              </span>
            </a>
          ) : null}

          {mediaType === "video" && mediaUrl ? (
            <video
              controls
              src={mediaUrl}
              className="mb-1 max-h-56 w-full rounded-md"
              preload="metadata"
            />
          ) : null}

          {mediaUrl && !mediaType ? (
            <a
              href={mediaUrl}
              target="_blank"
              rel="noreferrer"
              className="mb-1 block text-xs font-medium underline"
            >
              Ver archivo
            </a>
          ) : null}

          <div className="flex flex-wrap items-end gap-x-3 gap-y-0.5">
            {text ? (
              <p className="min-w-0 wrap-break-word whitespace-pre-wrap leading-relaxed">{text}</p>
            ) : null}
            <span
              className={cn(
                "shrink-0 select-none pb-px text-[10px] leading-none tabular-nums opacity-70",
                !text && "ml-auto"
              )}
            >
              {formatTime(message.createdAt)}
            </span>
          </div>
        </div>

        {reactions.length > 0 ? (
          <div
            className={cn(
              "absolute -bottom-2.5 flex gap-0.5",
              isOut ? "right-1" : "left-1"
            )}
          >
            {reactions.map((reaction) => (
              <button
                key={reaction.emoji}
                type="button"
                className="rounded-full border border-border bg-background px-1.5 text-xs leading-5 shadow-sm"
                onClick={() => onReact?.(message, reaction.emoji)}
              >
                {reaction.emoji}
              </button>
            ))}
          </div>
        ) : null}

        <div
          className={cn(
            "absolute top-1/2 z-10 hidden -translate-y-1/2 items-center gap-0.5 rounded-lg border border-border bg-background p-0.5 shadow-sm group-hover:flex",
            isOut ? "right-full mr-1" : "left-full ml-1"
          )}
        >
          {MESSAGE_REACTIONS.slice(0, 3).map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="rounded-md px-1 py-0.5 text-sm hover:bg-muted"
              onClick={() => onReact?.(message, emoji)}
            >
              {emoji}
            </button>
          ))}
          <button
            type="button"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Responder"
            onClick={() => onReply?.(message)}
          >
            <Reply className="h-3.5 w-3.5" />
          </button>
        </div>

        {menu ? (
          <div
            ref={menuRef}
            className="fixed z-50 w-52 rounded-lg border border-border bg-popover p-1 shadow-md"
            style={{ left: menu.x, top: menu.y }}
          >
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
              onClick={() => {
                onReply?.(message);
                setMenu(null);
              }}
            >
              <Reply className="h-3.5 w-3.5" />
              Responder
            </button>
            <div className="flex flex-wrap gap-1 px-2 py-1.5">
              {MESSAGE_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="rounded-md px-1.5 py-1 text-base hover:bg-muted"
                  onClick={() => {
                    onReact?.(message, emoji);
                    setMenu(null);
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
