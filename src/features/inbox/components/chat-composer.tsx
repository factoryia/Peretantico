"use client";

import { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Paperclip, Send, Smile, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const EMOJIS = [
  "😀", "😊", "🙏", "👍", "❤️", "🎉", "✅", "📎",
  "📷", "📄", "🚚", "⏳", "💬", "🙂", "😅", "👋",
  "🤝", "💪", "🙌", "🔥", "⭐", "✨", "💯", "🎁",
];

const ACCEPT =
  "image/jpeg,image/png,image/webp,application/pdf,audio/mpeg,audio/ogg,audio/wav,audio/webm,audio/mp4";

function detectMediaType(file: File): "image" | "audio" | "document" | null {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type === "application/pdf") return "document";
  return null;
}

interface ChatComposerProps {
  contactId: string | null;
  disabled?: boolean;
  replyTo?: { id: string; content: string } | null;
  onClearReply?: () => void;
  onSend: (args: {
    content?: string;
    mediaStorageId?: Id<"_storage">;
    mediaType?: "image" | "audio" | "document";
    filename?: string;
    replyToMessageId?: Id<"ycloudMessages">;
  }) => Promise<void>;
}

export function ChatComposer({
  contactId,
  disabled,
  replyTo,
  onClearReply,
  onSend,
}: ChatComposerProps) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const generateUploadUrl = useMutation(api.files.generateUploadUrl);

  const canSend = Boolean(contactId) && !disabled && !sending;

  async function uploadFile(file: File): Promise<Id<"_storage">> {
    const postUrl = await generateUploadUrl();
    const result = await fetch(postUrl, {
      method: "POST",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
    if (!result.ok) throw new Error("No se pudo subir el archivo");
    const { storageId } = (await result.json()) as { storageId: Id<"_storage"> };
    return storageId;
  }

  async function handleSendText() {
    const content = message.trim();
    if (!content || !contactId) return;
    try {
      setSending(true);
      await onSend({
        content,
        replyToMessageId: replyTo?.id as Id<"ycloudMessages"> | undefined,
      });
      setMessage("");
      onClearReply?.();
    } finally {
      setSending(false);
    }
  }

  async function handleFileChange(file: File | null) {
    if (!file || !contactId) return;
    const mediaType = detectMediaType(file);
    if (!mediaType) {
      toast.error("Formato no soportado. Usa imagen, audio o PDF.");
      return;
    }
    if (file.size > 16 * 1024 * 1024) {
      toast.error("El archivo supera el límite de 16 MB.");
      return;
    }
    try {
      setSending(true);
      const storageId = await uploadFile(file);
      await onSend({
        content: message.trim() || undefined,
        mediaStorageId: storageId,
        mediaType,
        filename: mediaType === "document" ? file.name : undefined,
        replyToMessageId: replyTo?.id as Id<"ycloudMessages"> | undefined,
      });
      setMessage("");
      onClearReply?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo enviar el archivo.");
    } finally {
      setSending(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="shrink-0 border-t border-border bg-background px-3 py-3 md:px-4">
      {replyTo ? (
        <div className="mb-2 flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-primary">Respondiendo</p>
            <p className="truncate text-xs text-muted-foreground">{replyTo.content || "Mensaje"}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground"
            onClick={onClearReply}
            aria-label="Cancelar respuesta"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : null}
    <div className="flex items-end gap-2">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
      />

      {/* Emoji + attach */}
      <div className="flex shrink-0 items-center gap-1">
        <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={!canSend}
              className="h-9 w-9 text-muted-foreground"
              aria-label="Emojis"
            >
              <Smile className="h-5 w-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-3" align="start" side="top">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Emojis
            </p>
            <div className="grid grid-cols-8 gap-0.5">
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="rounded-md p-1.5 text-xl hover:bg-muted"
                  onClick={() => {
                    setMessage((prev) => prev + emoji);
                    setEmojiOpen(false);
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={!canSend}
          className="h-9 w-9 text-muted-foreground"
          aria-label="Adjuntar archivo"
          onClick={() => fileInputRef.current?.click()}
        >
          <Paperclip className="h-5 w-5" />
        </Button>
      </div>

      {/* Text input */}
      <div className="flex min-w-0 flex-1 items-end rounded-lg border border-input bg-muted/40">
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={canSend ? "Escribe un mensaje" : "Selecciona una conversación"}
          disabled={!canSend}
          rows={1}
          className={cn(
            "min-h-10 max-h-36 flex-1 resize-none rounded-lg bg-transparent px-3 py-2.5 text-sm",
            "placeholder:text-muted-foreground focus:outline-none focus:ring-0",
            "disabled:cursor-not-allowed disabled:opacity-60"
          )}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void handleSendText();
            }
          }}
        />
      </div>

      {/* Send */}
      <Button
        type="button"
        size="icon"
        onClick={() => void handleSendText()}
        disabled={!canSend || !message.trim()}
        className={cn(
          "h-9 w-9 shrink-0 rounded-lg transition-colors",
          !(canSend && message.trim()) && "bg-muted text-muted-foreground hover:bg-muted"
        )}
      >
        <Send className="h-4 w-4" />
      </Button>
    </div>
    </div>
  );
}
