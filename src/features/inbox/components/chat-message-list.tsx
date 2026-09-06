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
    const items: Array<{ type: "day"; key: string; label: string } | { type: "msg"; message: ChatMessage }> =
      [];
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
    <div className="min-h-0 flex-1 overflow-y-auto bg-muted/30 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="min-h-full space-y-3 px-4 py-5 md:px-8">
        {grouped.length === 0 ? (
          <div className="flex justify-center py-10">
            <span className="text-xs text-muted-foreground">
              Sin mensajes. El historial se guarda automáticamente.
            </span>
          </div>
        ) : (
          grouped.map((item) =>
            item.type === "day" ? (
              <div key={item.key} className="flex justify-center py-2">
                <span className="text-[11px] font-medium text-muted-foreground">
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
