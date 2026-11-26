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
  "image/*,video/mp4,video/webm,video/quicktime,audio/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv";

function detectMediaType(file: File): "image" | "video" | "audio" | "document" | null {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (
    file.type === "application/pdf" ||
    file.type.includes("word") ||
    file.type.includes("excel") ||
    file.type.includes("spreadsheet") ||
    file.type.includes("powerpoint") ||
    file.type.includes("presentation") ||
    file.type.startsWith("text/") ||
    ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "csv"].includes(ext)
  ) {
    return "document";
  }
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
    mediaType?: "image" | "video" | "audio" | "document";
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
      toast.error("Formato no soportado. Usa imágenes, PDF, Word, Excel, audio o video.");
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
    <div className="shrink-0 border-t border-slate-200/80 bg-[#F0F2F5] px-3 py-2.5 md:px-4">
      {replyTo ? (
        <div className="mb-2 flex items-center gap-2 rounded-xl border-l-4 border-l-[#00A884] bg-white px-3 py-2 shadow-xs">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-[#00A884]">Respondiendo mensaje</p>
            <p className="truncate text-xs text-slate-600">{replyTo.content || "Mensaje"}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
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
        <div className="flex shrink-0 items-center gap-0.5">
          <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={!canSend}
                className="h-10 w-10 rounded-full text-[#54656F] hover:bg-black/[0.06] hover:text-[#111B21]"
                aria-label="Emojis"
              >
                <Smile className="h-5 w-5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 rounded-xl border-slate-200 bg-white p-3 shadow-xl" align="start" side="top">
              <p className="mb-2 text-xs font-semibold text-slate-500">
                Emojis
              </p>
              <div className="grid grid-cols-8 gap-0.5">
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className="rounded-lg p-1.5 text-xl hover:bg-slate-100 cursor-pointer"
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
            className="h-10 w-10 rounded-full text-[#54656F] hover:bg-black/[0.06] hover:text-[#111B21]"
            aria-label="Adjuntar archivo"
            onClick={() => fileInputRef.current?.click()}
          >
            <Paperclip className="h-5 w-5" />
          </Button>
        </div>

        {/* Text input */}
        <div className="flex min-w-0 flex-1 items-end rounded-2xl border border-slate-200/80 bg-white shadow-xs focus-within:border-sky-400">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={canSend ? "Escribe un mensaje" : "Selecciona una conversación"}
            disabled={!canSend}
            rows={1}
            className={cn(
              "min-h-10 max-h-36 flex-1 resize-none rounded-2xl bg-transparent px-4 py-2.5 text-sm text-slate-900",
              "placeholder:text-slate-400 focus:outline-none focus:ring-0",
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
            "h-10 w-10 shrink-0 rounded-full transition-all",
            canSend && message.trim()
              ? "bg-[#00A884] from-[#00A884] to-[#009675] text-white shadow-sm hover:from-[#009675] hover:to-[#008266]"
              : "bg-slate-200 from-slate-200 to-slate-200 text-slate-400 shadow-none hover:from-slate-200 hover:to-slate-200"
          )}
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
