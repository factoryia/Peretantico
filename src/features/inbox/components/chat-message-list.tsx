"use client";

import { useEffect, useMemo, useRef } from "react";
import { ChatMessageBubble, type ChatMessage } from "./chat-message-bubble";

function formatDayLabel(ts: number) {
  const date = new Date(ts);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday.getTime() - 86_400_000);

  if (date >= startOfToday) return "Hoy";
  if (date >= startOfYesterday) return "Ayer";
  return date.toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function dayKey(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function ChatMessageList({
  messages,
  onReply,
  onReact,
}: {
  messages: ChatMessage[];
  onReply?: (message: ChatMessage) => void;
  onReact?: (message: ChatMessage, emoji: string) => void;
}) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const grouped = useMemo(() => {
    const items: Array<
      | { type: "day"; key: string; label: string }
      | { type: "msg"; message: ChatMessage }
    > = [];
    let lastDay = "";
    for (const message of messages) {
      const key = dayKey(message.createdAt);
      if (key !== lastDay) {
        lastDay = key;
        items.push({ type: "day", key, label: formatDayLabel(message.createdAt) });
      }
      items.push({ type: "msg", message });
    }
    return items;
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto whatsapp-wallpaper">
      <div className="mx-auto flex min-h-full max-w-4xl flex-col space-y-2.5 px-4 py-5 md:px-10">
        {grouped.length === 0 ? (
          <div className="flex justify-center py-10">
            <span className="rounded-lg bg-white/90 px-3.5 py-1.5 text-xs font-medium text-slate-600 shadow-xs">
              Sin mensajes. El historial se guarda automáticamente.
            </span>
          </div>
        ) : (
          grouped.map((item) =>
            item.type === "day" ? (
              <div key={item.key} className="flex justify-center py-2">
                <span className="rounded-lg border border-black/[0.05] bg-white/95 px-3 py-1 text-[11px] font-medium capitalize text-slate-600 shadow-xs">
                  {item.label}
                </span>
              </div>
            ) : (
              <ChatMessageBubble
                key={item.message._id}
                message={item.message}
                replyPreview={
                  item.message.replyToMessageId
                    ? messages.find((row) => row._id === item.message.replyToMessageId)?.content
                    : null
                }
                onReply={onReply}
                onReact={onReact}
              />
            )
          )
        )}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}
