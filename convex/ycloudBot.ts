import { v } from "convex/values";
import { action, internalAction } from "./_generated/server";
import type { ActionCtx } from "./_generated/server";
import { anyApi } from "convex/server";
import { components, internal } from "./_generated/api";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Id } from "./_generated/dataModel";
import type { ToolSet } from "ai";
import { tanticoAgent } from "./system/ai/agents/tanticoAgent";
import { searchProfileByNumber } from "./system/ai/tools/searchProfileByNumber";
import { getSpecialDateToday } from "./system/ai/tools/getSpecialDateToday";
import { listServices } from "./system/ai/tools/listServices";
import { getServiceFields } from "./system/ai/tools/getServiceFields";
import { validateServiceField } from "./system/ai/tools/validateServiceField";
import { createApplicantProfile } from "./system/ai/tools/createApplicantProfile";
import { createRequest } from "./system/ai/tools/createRequest";
import { getRequestStatus } from "./system/ai/tools/getRequestStatus";
import { escalateToHuman } from "./system/ai/tools/escalateToHuman";
import { HUMAN_ESCALATION_REPLY } from "./system/ai/escalationReply";
import { buildRequestCompletionMessage } from "./system/ai/requestCompletion";
import { resolveRequestFlow } from "./system/requestFlow";
import {
  buildPriorityQuestion,
  buildServicesListReply,
  buildInboundContextPrompt,
  deriveInboundFlowDecision,
  extractCreateRequestCompletion,
  getSessionFlow,
  getUnsupportedIntentReply,
  isResetThreadTitle,
  lastOutboundLooksLikePriorityQuestion,
  normalizeForMatch,
  parsePriorityAnswer,
  resolveAgentEmptyReply,
  resolveServiceFromInboundText,
  shouldResetStaleThreadOnEmptyChat,
} from "./ycloudBot.helpers";
import { mergeSessionFlow } from "./whatsappBotState";

type MediaType = "image" | "video" | "audio" | "document";

type AgentToolResult = {
  type?: string;
  toolName?: string;
  input?: Record<string, unknown>;
  result?: unknown;
  output?: unknown;
};

function unwrapToolPayload(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null;
  const boxed = value as { type?: unknown; value?: unknown };
  if (boxed.type === "json" && boxed.value && typeof boxed.value === "object") {
    return boxed.value as Record<string, unknown>;
  }
  return value as Record<string, unknown>;
}

async function syncDeterministicSessionFlow(args: {
  ctx: Pick<ActionCtx, "runMutation" | "runQuery">;
  internalAny: typeof anyApi;
  sessionId: Id<"botSessions">;
  session: {
    serviceId?: Id<"services">;
    fieldIds?: Id<"serviceFields">[];
    currentFieldIndex?: number | null;
    data?: unknown;
  };
  toolResults?: unknown[];
}) {
  const toolResults = Array.isArray(args.toolResults) ? (args.toolResults as AgentToolResult[]) : [];
  if (toolResults.length === 0) return;

  let serviceId = args.session.serviceId ? String(args.session.serviceId) : null;
  let fieldIds = Array.isArray(args.session.fieldIds) ? args.session.fieldIds.map((id) => String(id)) : [];
  let currentData = args.session.data;

  for (const toolResult of toolResults) {
    if (toolResult?.type !== "tool-result") continue;
    const input = unwrapToolPayload(toolResult.input) ?? {};
    const output = unwrapToolPayload(toolResult.output) ?? unwrapToolPayload(toolResult.result) ?? {};

    if (toolResult.toolName === "getServiceFields") {
      const found = output.found !== false;
      const service = output.service && typeof output.service === "object" ? (output.service as Record<string, unknown>) : null;
      if (!found || !service?.id) continue;

      serviceId = String(service.id);
      fieldIds = Array.isArray(output.fields)
        ? output.fields
            .map((field) => (field && typeof field === "object" ? String((field as Record<string, unknown>).id ?? "") : ""))
            .filter(Boolean)
        : [];

      currentData = mergeSessionFlow(currentData, {
        stage: typeof output.branchKey === "string" ? "fields" : "branch",
        branchKey: typeof output.branchKey === "string" ? output.branchKey : null,
        pendingFieldIds: fieldIds,
      });
    }

    if (toolResult.toolName === "validateServiceField" && output.ok === true) {
      const fieldId = String(input.fieldId ?? "").trim();
      if (!fieldId) continue;
      const normalizedValue = output.normalizedValue;
      currentData = mergeSessionFlow(currentData, {
        stage: "fields",
        collectedData: { [fieldId]: normalizedValue },
      });
    }

    if (toolResult.toolName === "createRequest") {
      const paymentMethod = String(input.paymentMethod ?? "").trim() || null;
      currentData = mergeSessionFlow(currentData, {
        paymentDraft: { method: paymentMethod },
      });
    }
  }

  if (!serviceId) return;

  const service = await args.ctx.runQuery(args.internalAny.services.get, {
    id: serviceId,
  }).catch(() => null);
  const serviceRecord = service && typeof service === "object" ? (service as Record<string, unknown>) : null;
  if (!serviceRecord) return;

  const flow = (currentData && typeof currentData === "object" && "flow" in (currentData as Record<string, unknown>)
    ? ((currentData as Record<string, unknown>).flow as Record<string, unknown> | undefined)
    : undefined) ?? {};

  const resolved = resolveRequestFlow({
    workflowMode: String(serviceRecord.workflowMode ?? "legacy"),
    workflowConfig: (serviceRecord.workflowConfig ?? undefined) as Parameters<typeof resolveRequestFlow>[0]["workflowConfig"],
    fieldIds,
    collectedData:
      flow.collectedData && typeof flow.collectedData === "object"
        ? (flow.collectedData as Record<string, unknown>)
        : undefined,
    branchKey: typeof flow.branchKey === "string" ? flow.branchKey : null,
    addressConfirmed: Boolean(flow.addressConfirmed || flow.draftAddress),
    paymentMethod:
      flow.paymentDraft && typeof flow.paymentDraft === "object" && typeof (flow.paymentDraft as Record<string, unknown>).method === "string"
        ? String((flow.paymentDraft as Record<string, unknown>).method)
        : null,
  });

  currentData = mergeSessionFlow(currentData, {
    stage: resolved.stage,
    branchKey: resolved.branchKey,
    pendingFieldIds: resolved.pendingFieldIds,
  });

  const nextFieldIndex = resolved.pendingFieldIds.length > 0 ? fieldIds.indexOf(resolved.pendingFieldIds[0]) : -1;

  await args.ctx.runMutation(args.internalAny.whatsappBotState.patchSession, {
    id: args.sessionId,
    serviceId: serviceId as unknown as Id<"services">,
    fieldIds: fieldIds.map((id) => id as unknown as Id<"serviceFields">),
    currentFieldIndex: nextFieldIndex >= 0 ? nextFieldIndex : null,
    data: currentData,
    state: resolved.stage === "complete" ? "INIT" : "IN_PROGRESS",
  });
}

function normalizeWhatsAppContactId(raw: string): string {
  const trimmed = (raw ?? "").trim();
  if (trimmed.startsWith("whatsapp:")) return trimmed;
  const num = trimmed.replace(/\s/g, "");
  if (!num) return "whatsapp:+unknown";
  return `whatsapp:${num.startsWith("+") ? num : `+${num}`}`;
}

function normalizePhoneDigits(input: string): string {
  return (input ?? "").replace(/[^\d+]/g, "").trim();
}

function phoneVariants(raw: string): string[] {
  const t = normalizePhoneDigits(raw);
  if (!t) return [];

  const noPlus = t.replace(/^\+/, "");
  const digitsOnly = noPlus.replace(/\D/g, "");

  const variants = new Set<string>();
  variants.add(t);
  variants.add(noPlus);
  if (digitsOnly) variants.add(digitsOnly);

  if (digitsOnly.length === 10 && digitsOnly.startsWith("3")) {
    variants.add(`+57${digitsOnly}`);
    variants.add(`57${digitsOnly}`);
  }

  if (digitsOnly.length === 12 && digitsOnly.startsWith("57")) {
    variants.add(`+${digitsOnly}`);
    variants.add(digitsOnly.slice(2));
  }

  return Array.from(variants).filter(Boolean);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractTextFromMessageContent(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  let out = "";
  for (const part of content) {
    if (typeof part === "object" && part !== null && "type" in part) {
      const t = (part as { type?: unknown }).type;
      if (t === "text" && "text" in (part as object)) {
        const text = (part as { text?: unknown }).text;
        if (typeof text === "string") out += text;
      }
    }
  }
  return out;
}

async function enqueueOutboundMessage(
  ctx: Pick<ActionCtx, "runMutation" | "runQuery">,
  args: {
    contactId: string;
    content: string;
    inboundQueueId?: Id<"inboundQueue">;
  }
): Promise<void> {
  try {
    await ctx.runMutation(internal.queue.enqueueOutbound, {
      contactId: args.contactId,
      content: args.content,
      inboundQueueId: args.inboundQueueId,
    });
  } catch (err) {
    console.error("[enqueueOutboundMessage] Failed to enqueue:", err);
    // Fallback: try direct send if enqueue fails
    try {
      await sendWhatsAppText({
        contactId: args.contactId,
        content: args.content,
        credentials: await loadWhatsappCredentials(ctx),
      });
    } catch (sendErr) {
      console.error("[enqueueOutboundMessage] Fallback send also failed:", sendErr);
    }
  }
}

type OutboundMediaType = "image" | "video" | "audio" | "document";

export type WhatsappCredentials = { apiKey?: string; phoneNumber?: string };

/**
 * Credenciales de YCloud: primero lo configurado desde el panel, y si no hay
 * nada guardado, las variables de entorno.
 */
async function loadWhatsappCredentials(ctx: {
  runQuery?: ActionCtx["runQuery"];
}): Promise<WhatsappCredentials> {
  if (typeof ctx.runQuery === "function") {
    try {
      const row = (await ctx.runQuery(anyApi.whatsappConfig.getCredentials, {})) as
        | WhatsappCredentials
        | null;
      if (row?.apiKey || row?.phoneNumber) return row;
    } catch (err) {
      console.warn("[whatsapp] No se pudo leer la configuración guardada:", err);
    }
  }
  return {
    apiKey: process.env.YCLOUD_API_KEY,
    phoneNumber: process.env.YCLOUD_PHONE_NUMBER,
  };
}

async function sendWhatsAppMedia(args: {
  contactId: string;
  mediaType: OutboundMediaType;
  mediaLink: string;
  caption?: string;
  filename?: string;
  credentials: WhatsappCredentials;
}): Promise<string | null> {
  const apiKey = args.credentials.apiKey;
  const fromNumber = args.credentials.phoneNumber;
  if (!apiKey || !fromNumber) {
    console.warn("[sendWhatsAppMedia] WhatsApp sin configurar (falta API Key o número)");
    return null;
  }

  const toRaw = args.contactId.replace(/^whatsapp:/, "").trim().replace(/\s/g, "");
  const to = toRaw.startsWith("+") ? toRaw : `+${toRaw}`;
  const fromRaw = fromNumber.trim().replace(/\s/g, "");
  const from = fromRaw.startsWith("+") ? fromRaw : `+${fromRaw}`;

  const mediaPayload: Record<string, unknown> = { link: args.mediaLink };
  if (args.caption?.trim()) mediaPayload.caption = args.caption.trim();
  if (args.mediaType === "document" && args.filename?.trim()) {
    mediaPayload.filename = args.filename.trim();
  }

  const payload = JSON.stringify({
    from,
    to,
    type: args.mediaType,
    [args.mediaType]: mediaPayload,
  });

  const res = await fetch("https://api.ycloud.com/v2/whatsapp/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": apiKey,
    },
    body: payload,
  });

  const data = (await res.json()) as { id?: string; status?: string; message?: string };
  if (!res.ok) {
    console.error(
      `[sendWhatsAppMedia] Failed to=${to} status=${res.status} error=${data.message ?? data.status ?? res.statusText}`
    );
    throw new Error(data.message ?? data.status ?? res.statusText);
  }
  return data.id ?? null;
}

async function sendWhatsAppText(args: {
  contactId: string;
  content: string;
  credentials: WhatsappCredentials;
}): Promise<string | null> {
  const apiKey = args.credentials.apiKey;
  const fromNumber = args.credentials.phoneNumber;
  if (!apiKey || !fromNumber) {
    console.warn("[sendWhatsAppText] WhatsApp sin configurar (falta API Key o número)");
    return null;
  }

  const toRaw = args.contactId.replace(/^whatsapp:/, "").trim().replace(/\s/g, "");
  const to = toRaw.startsWith("+") ? toRaw : `+${toRaw}`;
  const fromRaw = fromNumber.trim().replace(/\s/g, "");
  const from = fromRaw.startsWith("+") ? fromRaw : `+${fromRaw}`;

  const payload = JSON.stringify({
    from,
    to,
    type: "text",
    text: { body: args.content.trim() },
  });

  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch("https://api.ycloud.com/v2/whatsapp/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey,
      },
      body: payload,
    });

    const data = (await res.json()) as { id?: string; status?: string; message?: string };
    
    if (res.ok) return data.id ?? null;

    const shouldRetry = res.status === 429 || res.status >= 500;
    if (attempt === 0 && shouldRetry) {
      await sleep(500);
      continue;
    }
    console.error("[sendWhatsAppText] Failed to=${to} status=${res.status} error=${data.message ?? data.status ?? res.statusText}");
    throw new Error(data.message ?? data.status ?? res.statusText);
  }

  return null;
}

async function clearContactMessageHistory(
  ctx: Pick<ActionCtx, "runMutation">,
  internalAny: typeof anyApi,
  contactId: string
): Promise<void> {
  for (;;) {
    const res = await ctx.runMutation(internalAny.ycloudState.deleteMessagesByContactBatch, {
      contactId,
      limit: 500,
    });
    const boxed = res && typeof res === "object" ? (res as Record<string, unknown>) : null;
    if (boxed?.isDone === true) break;
  }
}

async function applyConversationReset(args: {
  ctx: Pick<ActionCtx, "runAction" | "runMutation">;
  internalAny: typeof anyApi;
  sessionId: Id<"botSessions">;
  contactId: string;
  customerName?: string;
  currentThreadId?: string;
  newThreadId: string;
  clearProfileAssociation: boolean;
  deleteCurrentThreadMessages: boolean;
}): Promise<void> {
  if (args.deleteCurrentThreadMessages && args.currentThreadId) {
    await args.ctx
      .runAction(components.agent.threads.deleteAllForThreadIdSync, { threadId: args.currentThreadId })
      .catch(() => null);
  }

  await clearContactMessageHistory(args.ctx, args.internalAny, args.contactId);

  if (args.clearProfileAssociation) {
    await args.ctx.runMutation(args.internalAny.whatsappBotState.clearProfileAssociationForContact, {
      contactId: args.contactId,
    });
  }

  await args.ctx.runMutation(args.internalAny.conversationState.resetConversationForContact, {
    contactId: args.contactId,
    newThreadId: args.newThreadId,
    customerName: args.customerName,
  });

  await args.ctx.runMutation(args.internalAny.whatsappBotState.patchSession, {
    id: args.sessionId,
    threadId: args.newThreadId,
    profileId: args.clearProfileAssociation ? null : undefined,
    serviceId: null,
    fieldIds: null,
    currentFieldIndex: null,
    data: {},
    attachments: [],
    state: "INIT",
  });
}

export const processInboundMessage = internalAction({
  args: {
    eventId: v.string(),
    contactId: v.string(),
    customerName: v.optional(v.string()),
    text: v.string(),
    mediaUrl: v.optional(v.string()),
    mediaId: v.optional(v.string()),
    mediaType: v.optional(
      v.union(v.literal("image"), v.literal("video"), v.literal("audio"), v.literal("document"))
    ),
    mediaFilename: v.optional(v.string()),
    mediaFilenames: v.optional(v.array(v.string())),
    mediaStorageIds: v.optional(v.array(v.string())),
    attempt: v.optional(v.number()),
    skipInboundPersist: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const internalAny = anyApi;
    const contactId = normalizeWhatsAppContactId(args.contactId);

    let hasLock = false;
    try {
      const attempt = Math.max(0, Math.min(args.attempt ?? 0, 25));
      const lock = await ctx.runMutation(internalAny.ycloudState.acquireProcessingLock, {
        contactId,
        ownerEventId: args.eventId,
        ttlMs: 60_000,
      });
      if (!lock?.ok) {
        if (attempt >= 25) return;
        await ctx.scheduler.runAfter(250, internalAny.ycloudBot.processInboundMessage, {
          ...args,
          contactId,
          attempt: attempt + 1,
        });
        return;
      }
      hasLock = true;

      const dedupe = await ctx.runMutation(internalAny.ycloudState.recordProcessedEvent, {
        eventId: args.eventId,
      });
      if (dedupe?.duplicate) return;

      await ctx.runMutation(internalAny.ycloudState.markConnected, {});

      await ctx.runMutation(internalAny.whatsappBotState.ensureApplicant, {
        contactId,
        phoneNumber: contactId.replace(/^whatsapp:/, ""),
        customerName: args.customerName,
      });

      const applicant = await ctx.runQuery(internalAny.whatsappBotState.getApplicantByContact, { contactId });
      const applicantProfileId = (applicant as { profileId?: string | null })?.profileId ?? null;

      const sessionId = await ctx.runMutation(internalAny.whatsappBotState.ensureSession, {
        contactId,
      });

      // MEDIA HANDLING: Use pre-downloaded IDs from queue worker, or download now
      let mediaStorageId: Id<"_storage"> | undefined;
      let mediaStorageIds: Id<"_storage">[] = [];

      if (args.mediaStorageIds && args.mediaStorageIds.length > 0) {
        // Queue worker already downloaded all media — use them directly
        mediaStorageIds = args.mediaStorageIds.map((id) => id as Id<"_storage">);
        mediaStorageId = mediaStorageIds[0];
        console.log(`[processInboundMessage] Using ${mediaStorageIds.length} pre-downloaded media files from queue`);
      } else if (args.mediaUrl) {
        // IMMEDIATE MEDIA DOWNLOAD: Try to download media right now while URL is fresh
        const { apiKey } = await loadWhatsappCredentials(ctx);
        const headers: Record<string, string> = {};
        if (apiKey) headers["X-API-Key"] = apiKey;

        try {
          console.log("Attempting immediate media download from webhook URL...");
          const res = await fetch(args.mediaUrl, { headers });
          console.log("Immediate download response:", res.status);

          if (res.ok) {
            const contentType = res.headers.get("content-type") ?? undefined;
            const arrayBuffer = await res.arrayBuffer();
            const blob = new Blob([arrayBuffer], contentType ? { type: contentType } : undefined);
            mediaStorageId = await ctx.storage.store(blob);
            mediaStorageIds = [mediaStorageId];
            console.log("Media downloaded immediately, storageId:", mediaStorageId);
          } else {
            console.warn("Immediate download failed with status:", res.status);
          }
        } catch (downloadError) {
          console.warn("Error in immediate media download:", downloadError);
        }
      }

      // Clear any pending media since we downloaded successfully
      if (mediaStorageId) {
        await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
          id: sessionId,
          pendingMediaUrl: null,
          pendingMediaId: null,
          pendingMediaType: null,
          pendingMediaFilename: null,
        });
      }

      let session = await ctx.runQuery(internalAny.whatsappBotState.getSessionByContact, {
        contactId,
      });

      if (!session) return;

      const resetLocalSessionState = (nextThreadId?: string) => {
        session = {
          ...session,
          ...(nextThreadId !== undefined ? { threadId: nextThreadId } : {}),
          serviceId: undefined,
          fieldIds: undefined,
          currentFieldIndex: undefined,
          data: {},
          attachments: [],
          state: "INIT",
        };
      };

      // MEDIA DEBOUNCE: When there's an active flow and ONLY media arrives (no text),
      // queue it and wait 3 seconds for more files before processing.
      // This prevents multiple parallel AI calls when user sends multiple files at once.
      // SKIP if queue worker already pre-downloaded all media (debounce handled at queue level)
      const hasActiveFlow = Boolean(session.serviceId && session.fieldIds && session.fieldIds.length > 0);
      const isMediaOnly = !args.text.trim() && args.mediaType;
      const hasPreDownloadedMedia = args.mediaStorageIds && args.mediaStorageIds.length > 0;

      if (isMediaOnly && hasActiveFlow && mediaStorageId && !hasPreDownloadedMedia) {
        const existingIds = (session.pendingMediaStorageIds as Id<"_storage">[] | undefined) ?? [];
        const newIds = [...existingIds, mediaStorageId];
        const debounceUntil = Date.now() + 3000; // 3 second debounce window

        await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
          id: sessionId,
          pendingMediaStorageIds: newIds,
          mediaDebounceUntil: debounceUntil,
        });

        // Re-schedule processing after debounce window
        await ctx.scheduler.runAfter(3500, internalAny.ycloudBot.processInboundMessage, {
          ...args,
          text: "", // Empty text - we're processing queued media
          mediaUrl: undefined, // Already downloaded
          mediaId: undefined,
          mediaType: undefined,
          attempt: 0,
        });

        // Send immediate acknowledgment so user knows files are being received
        if (existingIds.length === 0) {
          const ackText = "Recibiendo tus archivos, por favor espera un momento...";
          await enqueueOutboundMessage(ctx, { contactId, content: ackText });
        }

        return; // Don't process yet — wait for debounce
      }

      // If we're past the debounce window and have queued media, process all together
      let batchedMediaIds: Id<"_storage">[] = [];

      // Priority: use pre-downloaded IDs from queue worker
      if (mediaStorageIds.length > 0) {
        batchedMediaIds = [...mediaStorageIds];
      } else if (session.pendingMediaStorageIds && session.pendingMediaStorageIds.length > 0) {
        const debounceUntil = session.mediaDebounceUntil ?? 0;
        if (Date.now() >= debounceUntil) {
          // Debounce window expired — process all queued media
          batchedMediaIds = [...session.pendingMediaStorageIds];
          await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
            id: sessionId,
            pendingMediaStorageIds: null,
            mediaDebounceUntil: null,
          });
        } else {
          // Still within debounce window — wait more
          return;
        }
      }

      if (session.state === "INIT" && session.serviceId) {
        await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
          id: sessionId,
          serviceId: null,
          fieldIds: null,
          currentFieldIndex: null,
          data: {},
          attachments: [],
          state: "INIT",
        });
        resetLocalSessionState();
      }

      const conv = await ctx.runMutation(internalAny.conversationState.ensureConversationForContact, {
        contactId,
        customerName: args.customerName,
        threadId: session.threadId as string | undefined,
      });

      let createdFreshThread = false;
      let threadId = (conv as { threadId?: string | undefined }).threadId as string | undefined;
      if (!threadId) {
        const created = await tanticoAgent.createThread(ctx, { title: `WhatsApp ${contactId}`, userId: contactId });
        await ctx.runMutation(internalAny.conversationState.setThreadIdForContact, {
          contactId,
          threadId: created.threadId,
          customerName: args.customerName,
        });
        await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
          id: sessionId,
          threadId: created.threadId,
          serviceId: null,
          fieldIds: null,
          currentFieldIndex: null,
          data: {},
          attachments: [],
          state: "INIT",
        });
        threadId = created.threadId;
        createdFreshThread = true;
        resetLocalSessionState(created.threadId);
      }
      if (threadId && session.threadId !== threadId) {
        await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
          id: sessionId,
          threadId,
          serviceId: null,
          fieldIds: null,
          currentFieldIndex: null,
          data: {},
          attachments: [],
          state: "INIT",
        });
        resetLocalSessionState(threadId);
      }

      if (!args.skipInboundPersist) {
        const inbound = await ctx.runMutation(internalAny.ycloudState.addInboundMessage, {
          contactId,
          customerName: args.customerName,
          content: args.text,
          mediaUrl: mediaStorageId ? undefined : args.mediaUrl, // Only store URL if we couldn't download
          mediaId: args.mediaId,
          mediaStorageId: mediaStorageId,
          mediaType: args.mediaType as MediaType | undefined,
        });

        await ctx.runMutation(internalAny.conversationState.updateLastMessage, {
          contactId,
          customerName: args.customerName,
          direction: "INBOUND",
          content: args.text,
          mediaType: args.mediaType as MediaType | undefined,
          createdAt: (inbound as { createdAt?: number }).createdAt ?? Date.now(),
        });
      }

      const botMuted = await ctx.runQuery(internalAny.ycloudState.getEffectiveMute, { contactId });
      if (botMuted) return;

      let resolvedProfile: { _id?: unknown; fullName?: unknown } | null = null;
      if (session.profileId) {
        resolvedProfile = await ctx.runQuery(internalAny.profiles.get, { id: session.profileId });
      }
      if (!resolvedProfile && applicantProfileId) {
        resolvedProfile = await ctx.runQuery(internalAny.profiles.get, { id: applicantProfileId });
      }
      if (!resolvedProfile) {
        const rawPhone = contactId.replace(/^whatsapp:/, "");
        for (const v of phoneVariants(rawPhone)) {
          resolvedProfile = await ctx.runQuery(internalAny.profiles.findByPhoneNumber, { phoneNumber: v });
          if (resolvedProfile) break;
        }
      }

      const resolvedProfileId = resolvedProfile?._id ? String(resolvedProfile._id) : null;
      if (resolvedProfileId && (!session.profileId || String(session.profileId) !== resolvedProfileId)) {
        await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
          id: sessionId,
          profileId: resolvedProfileId as unknown as Id<"profiles">,
        });
      }

      const rawText = (args.text ?? "").trim();
      const normalizedCommand = normalizeForMatch(rawText);
      const isResetCommand =
        normalizedCommand === "reset" ||
        normalizedCommand === "/reset" ||
        normalizedCommand === "reiniciar" ||
        normalizedCommand === "/reiniciar" ||
        normalizedCommand === "resetear" ||
        normalizedCommand === "borrar" ||
        normalizedCommand === "borrar memoria";

      if (isResetCommand) {
        const created = await tanticoAgent.createThread(ctx, { title: `WhatsApp ${contactId} (reset)`, userId: contactId });
        await applyConversationReset({
          ctx,
          internalAny,
          sessionId,
          contactId,
          customerName: args.customerName,
          currentThreadId: threadId,
          newThreadId: created.threadId,
          clearProfileAssociation: true,
          deleteCurrentThreadMessages: true,
        });

        const replyText = ["Listo. Reinicié la conversación.", "¿Qué servicio necesitas hoy?"].join("\n");
        await enqueueOutboundMessage(ctx, { contactId, content: replyText });
        await ctx.runMutation(internalAny.conversationState.updateLastMessage, {
          contactId,
          direction: "OUTBOUND",
          content: replyText,
          createdAt: Date.now(),
        });
        return;
      }

      let activeThread: { title?: string; _creationTime?: number } | null = null;
      if (threadId) {
        activeThread = (await ctx.runQuery(components.agent.threads.getThread, { threadId }).catch(() => null)) as {
          title?: string;
          _creationTime?: number;
        } | null;
        if (isResetThreadTitle(activeThread?.title)) {
          const created = await tanticoAgent.createThread(ctx, { title: `WhatsApp ${contactId}`, userId: contactId });
          await ctx.runMutation(internalAny.conversationState.resetConversationForContact, {
            contactId,
            newThreadId: created.threadId,
            customerName: args.customerName,
          });
          await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
            id: sessionId,
            threadId: created.threadId,
            serviceId: null,
            fieldIds: null,
            currentFieldIndex: null,
            data: {},
            attachments: [],
            state: "INIT",
          });
          threadId = created.threadId;
          createdFreshThread = true;
          activeThread = null;
          resetLocalSessionState(created.threadId);
        }
      }

      const wantsServices =
        normalizedCommand === "que servicios tiene" ||
        normalizedCommand === "que servicios tienen" ||
        normalizedCommand === "que servicios hay" ||
        normalizedCommand === "servicios" ||
        normalizedCommand === "servicios disponibles" ||
        normalizedCommand === "precios" ||
        normalizedCommand === "tarifas" ||
        normalizedCommand === "que precios tienen" ||
        normalizedCommand === "cuales son los precios" ||
        normalizedCommand.includes("que servicios") ||
        normalizedCommand.includes("servicios tiene");
      if (wantsServices) {
        const all = (await ctx.runQuery(internalAny.services.listAll, {})) as Array<{
          name?: string;
          price?: number;
          hasPriority?: boolean;
          priorityPrice?: number;
          status?: boolean;
        }>;
        const services = (all || [])
          .filter((s) => s.status !== false)
          .sort((a, b) => String(a.name ?? "").localeCompare(String(b.name ?? ""), "es"));
        const replyText = buildServicesListReply(services);
        await enqueueOutboundMessage(ctx, { contactId, content: replyText });
        await ctx.runMutation(internalAny.conversationState.updateLastMessage, {
          contactId,
          direction: "OUTBOUND",
          content: replyText,
          createdAt: Date.now(),
        });
        return;
      }

      const hasMedia = Boolean(
        args.mediaUrl ||
          args.mediaType ||
          (args.mediaStorageIds && args.mediaStorageIds.length > 0) ||
          batchedMediaIds.length > 0
      );
      const applicantNeedsProfile = (applicant as { state?: string } | null)?.state === "NEEDS_PROFILE";
      const recentMessages = (await ctx.runQuery(internalAny.ycloudState.listRecentMessages, {
        contactId,
        limit: 8,
      })) as Array<{ direction?: string; content?: string; createdAt?: number }>;
      let lastOutboundContent = "";
      for (let i = recentMessages.length - 1; i >= 0; i--) {
        const m = recentMessages[i];
        if (m?.direction === "OUTBOUND" && typeof m.content === "string") {
          lastOutboundContent = m.content;
          break;
        }
      }

      const oldestVisibleMessageAt =
        recentMessages.length > 0 && typeof recentMessages[0]?.createdAt === "number"
          ? recentMessages[0].createdAt
          : null;
      if (
        shouldResetStaleThreadOnEmptyChat({
          createdFreshThread,
          lastOutboundContent,
          hasSessionServiceId: Boolean(session.serviceId),
          sessionData: session.data,
          threadCreatedAt: activeThread?._creationTime ?? null,
          oldestVisibleMessageAt,
        })
      ) {
        const created = await tanticoAgent.createThread(ctx, { title: `WhatsApp ${contactId}`, userId: contactId });
        await ctx.runMutation(internalAny.conversationState.setThreadIdForContact, {
          contactId,
          threadId: created.threadId,
          customerName: args.customerName,
        });
        await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
          id: sessionId,
          threadId: created.threadId,
          serviceId: null,
          fieldIds: null,
          currentFieldIndex: null,
          data: {},
          attachments: [],
          state: "INIT",
        });
        threadId = created.threadId;
        createdFreshThread = true;
        resetLocalSessionState(created.threadId);
      }
      const allServices = (await ctx.runQuery(internalAny.services.listAll, {})) as Array<{
        _id?: Id<"services">;
        name?: string;
        status?: boolean;
        price?: number;
        hasPriority?: boolean;
        priorityPrice?: number;
      }>;
      const flowDecision = deriveInboundFlowDecision({
        rawText,
        hasMedia,
        lastOutboundContent,
        services: allServices || [],
        hasSessionServiceId: Boolean(session.serviceId),
        sessionFieldIdsCount: Array.isArray((session as { fieldIds?: unknown[] }).fieldIds)
          ? (((session as { fieldIds?: unknown[] }).fieldIds?.length ?? 0) as number)
          : 0,
        currentFieldIndex:
          typeof (session as { currentFieldIndex?: unknown }).currentFieldIndex === "number"
            ? ((session as { currentFieldIndex?: number }).currentFieldIndex ?? undefined)
            : undefined,
        applicantNeedsProfile,
      });
      const effectiveText = flowDecision.effectiveText;

      if (flowDecision.shouldBlock) {
        const replyText = getUnsupportedIntentReply();
        await enqueueOutboundMessage(ctx, { contactId, content: replyText });
        await ctx.runMutation(internalAny.conversationState.updateLastMessage, {
          contactId,
          direction: "OUTBOUND",
          content: replyText,
          createdAt: Date.now(),
        });
        return;
      }

      const sessionFlow = getSessionFlow(session.data);
      let resolvedIsPrioritized =
        typeof sessionFlow.isPrioritized === "boolean" ? sessionFlow.isPrioritized : undefined;

      if (lastOutboundLooksLikePriorityQuestion(flowDecision.normalizedLastOutbound)) {
        const priorityAnswer = parsePriorityAnswer(flowDecision.normalizedCommand);
        if (priorityAnswer !== null) {
          resolvedIsPrioritized = priorityAnswer;
          await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
            id: sessionId,
            data: mergeSessionFlow(session.data, {
              isPrioritized: priorityAnswer,
              priorityConfirmed: true,
              stage: "fields",
            }),
          });
        }
      }

      if (resolvedIsPrioritized === undefined && !sessionFlow.priorityConfirmed) {
        const serviceForPriority = session.serviceId
          ? (allServices || []).find((service) => String(service._id) === String(session.serviceId))
          : resolveServiceFromInboundText({
              effectiveText,
              normalizedLastOutbound: flowDecision.normalizedLastOutbound,
              services: allServices || [],
              hasSessionServiceId: false,
            });

        if (serviceForPriority?._id && !session.serviceId) {
          await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
            id: sessionId,
            serviceId: serviceForPriority._id as Id<"services">,
            state: "IN_PROGRESS",
          });
        }

        if (serviceForPriority?.hasPriority) {
          const replyText = buildPriorityQuestion(serviceForPriority);
          await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
            id: sessionId,
            serviceId: (serviceForPriority._id ?? session.serviceId) as Id<"services">,
            data: mergeSessionFlow(session.data, { stage: "priority" }),
            state: "IN_PROGRESS",
          });
          await enqueueOutboundMessage(ctx, { contactId, content: replyText });
          await ctx.runMutation(internalAny.conversationState.updateLastMessage, {
            contactId,
            direction: "OUTBOUND",
            content: replyText,
            createdAt: Date.now(),
          });
          return;
        }

        if (serviceForPriority || session.serviceId) {
          resolvedIsPrioritized = false;
          await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
            id: sessionId,
            data: mergeSessionFlow(session.data, {
              isPrioritized: false,
              priorityConfirmed: true,
            }),
          });
        }
      }

      const tools = {
        searchProfileByNumber,
        getSpecialDateToday,
        listServices,
        getServiceFields,
        validateServiceField,
        createApplicantProfile,
        createRequest,
        getRequestStatus,
        escalateToHuman,
      } satisfies ToolSet;

      // Get media info - pass mediaStorageIds + filenames to context (no expiring YCloud URLs)
      const contextPrompt = buildInboundContextPrompt({
        contactId,
        effectiveText,
        resolvedProfileId,
        resolvedProfileName: resolvedProfile?.fullName ? String(resolvedProfile.fullName) : null,
        mediaType: args.mediaType,
        mediaFilename: args.mediaFilename,
        mediaFilenames: args.mediaFilenames,
        mediaStorageId: batchedMediaIds.length > 0 ? String(batchedMediaIds[0]) : (mediaStorageId ? String(mediaStorageId) : undefined),
        mediaStorageIds: batchedMediaIds.length > 0 ? batchedMediaIds.map(String) : (mediaStorageId ? [String(mediaStorageId)] : undefined),
        sessionState: session.state ? String(session.state) : null,
        serviceId: session.serviceId ? String(session.serviceId) : null,
        currentFieldIndex: typeof session.currentFieldIndex === "number" ? session.currentFieldIndex : null,
        isPrioritized: typeof resolvedIsPrioritized === "boolean" ? resolvedIsPrioritized : null,
      });

      const response = await tanticoAgent.generateText(ctx, { threadId }, {
        prompt: contextPrompt,
        tools,
      });

      console.log("[processInboundMessage] Agent response:", {
        textLength: response.text?.length ?? 0,
        textPreview: (response.text ?? "").substring(0, 200),
        toolResultsCount: response.toolResults?.length ?? 0,
        toolNames: response.toolResults?.map((r) => r?.toolName).filter(Boolean),
      });

      await syncDeterministicSessionFlow({
        ctx,
        internalAny,
        sessionId,
        session,
        toolResults: response.toolResults,
      }).catch((syncError) => {
        console.error("Session flow sync error:", syncError);
      });

      const refreshedSession = (await ctx.runQuery(internalAny.whatsappBotState.getSessionByContact, {
        contactId,
      }).catch(() => null)) as typeof session | null;
      const activeSession = refreshedSession ?? session;
      const postSyncFlow = getSessionFlow(activeSession.data);
      const hadGetServiceFields = (response.toolResults ?? []).some(
        (toolResult) => toolResult?.type === "tool-result" && toolResult?.toolName === "getServiceFields"
      );
      let priorityOverrideReply: string | null = null;

      if (
        activeSession.serviceId &&
        hadGetServiceFields &&
        postSyncFlow.isPrioritized === undefined &&
        !postSyncFlow.priorityConfirmed
      ) {
        const selectedService = (allServices || []).find(
          (service) => String(service._id) === String(activeSession.serviceId)
        );
        if (selectedService?.hasPriority) {
          priorityOverrideReply = buildPriorityQuestion(selectedService);
          await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
            id: sessionId,
            data: mergeSessionFlow(activeSession.data, { stage: "priority" }),
          });
        } else {
          await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
            id: sessionId,
            data: mergeSessionFlow(activeSession.data, {
              isPrioritized: false,
              priorityConfirmed: true,
            }),
          });
        }
      }

      const rawCompletion = extractCreateRequestCompletion(response.toolResults);

      // NEW POLICY: If ok=true but no completion, create soft reset instead of new thread
      if (rawCompletion?.ok && !rawCompletion.completion) {
        rawCompletion.completion = {
          closeConversation: false,
          message: buildRequestCompletionMessage({
            applicationNumber: rawCompletion.applicationNumber,
            contextRestarted: false,
          }),
          closureApplied: false,
          contextRestarted: false,
          softReset: true,
        };
      }

      let replyText = (response.text ?? "").trim();
      console.log("[processInboundMessage] Initial replyText from response.text:", {
        length: replyText.length,
        preview: replyText.substring(0, 200),
      });

      // NEW POLICY: Soft reset instead of thread rotation
      // - No new thread creation
      // - No message deletion
      // - Keep profile association for identity continuity
      // - Only reset session state (service, fields, data)
      if (rawCompletion?.ok && rawCompletion.completion?.softReset) {
        // Soft reset: clear session state but keep profile/identity
        await ctx.runMutation(internalAny.whatsappBotState.patchSession, {
          id: sessionId,
          // Keep threadId - no rotation
          // Keep profileId - preserve identity
          serviceId: null,
          fieldIds: null,
          currentFieldIndex: null,
          data: {},
          attachments: [],
          state: "INIT",
        });

        // Close the conversation but keep thread (for context continuity if needed later)
        // Actually, per new policy: don't close anything, just reset for clean next message
        // The conversation stays open, just session state is reset
      }
        
      if (!replyText) {
        console.log("[processInboundMessage] replyText is empty, trying listMessages...");
        if (!threadId) {
          console.error("[processInboundMessage] No threadId available, cannot listMessages");
        } else {
          const messages = await tanticoAgent.listMessages(ctx, { threadId, paginationOpts: { numItems: 10, cursor: null } });
          console.log("[processInboundMessage] listMessages result:", { count: messages.page.length });
          const lastAssistant = [...messages.page].reverse().find((m) => m.message?.role === "assistant");
          if (lastAssistant) {
            const content = lastAssistant.message?.content;
            replyText = extractTextFromMessageContent(content).trim();
            console.log("[processInboundMessage] Got replyText from listMessages:", { length: replyText.length, preview: replyText.substring(0, 200) });
          }
        }
      }
        
      if (!replyText && threadId) {
        const messages = await tanticoAgent.listMessages(ctx, { threadId, paginationOpts: { numItems: 10, cursor: null } });
        const lastAssistant = [...messages.page].reverse().find((m) => m.message?.role === "assistant");
        if (lastAssistant) {
          const content = lastAssistant.message?.content;
          replyText = extractTextFromMessageContent(content).trim();
        }
      }

      if (rawCompletion?.ok && rawCompletion.completion?.closeConversation) {
        replyText = replyText || rawCompletion.completion.message?.trim() || "";
      }

      replyText = resolveAgentEmptyReply({
        assistantText: replyText,
        toolResults: response.toolResults,
        lastOutboundContent,
      });

      if (priorityOverrideReply) {
        replyText = priorityOverrideReply;
      }

      console.log("[processInboundMessage] Final replyText:", {
        length: replyText?.length ?? 0,
        preview: (replyText ?? "").substring(0, 300),
        hasContent: Boolean(replyText),
      });

      if (replyText) {
        await enqueueOutboundMessage(ctx, { contactId, content: replyText });
        await ctx.runMutation(internalAny.conversationState.updateLastMessage, {
          contactId,
          direction: "OUTBOUND",
          content: replyText,
          createdAt: Date.now(),
        });
      }
    } catch (error) {
      console.error("Bot error:", error);
      const reason =
        error instanceof Error ? error.message : "Error técnico al procesar el mensaje.";
      try {
        await ctx.runMutation(internalAny.conversationState.escalateToHumanByContact, {
          contactId,
          reason,
        });
        await enqueueOutboundMessage(ctx, { contactId, content: HUMAN_ESCALATION_REPLY });
        await ctx.runMutation(internalAny.conversationState.updateLastMessage, {
          contactId,
          direction: "OUTBOUND",
          content: HUMAN_ESCALATION_REPLY,
          createdAt: Date.now(),
        });
      } catch (sendError) {
        console.error("Bot escalation send error:", sendError);
      }
    } finally {
      if (hasLock) {
        try {
          await ctx.runMutation(internalAny.ycloudState.releaseProcessingLock, {
            contactId,
            ownerEventId: args.eventId,
          });
        } catch (releaseError) {
          console.error("Lock release error:", releaseError);
        }
      }
    }
  },
});

export const sendManualMessage = action({
  args: {
    contactId: v.string(),
    content: v.optional(v.string()),
    mediaStorageId: v.optional(v.id("_storage")),
    mediaType: v.optional(
      v.union(
        v.literal("image"),
        v.literal("video"),
        v.literal("audio"),
        v.literal("document")
      )
    ),
    filename: v.optional(v.string()),
    replyToMessageId: v.optional(v.id("ycloudMessages")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("No autorizado");

    const contactId = normalizeWhatsAppContactId(args.contactId);
    const content = (args.content ?? "").trim();
    const mediaType = args.mediaType as OutboundMediaType | undefined;

    if (!content && !mediaType) throw new Error("Mensaje vacío");

    let providerMessageId: string | null = null;
    let mediaStorageId: Id<"_storage"> | undefined;
    let persistedMediaUrl: string | undefined;

    if (mediaType && args.mediaStorageId) {
      mediaStorageId = args.mediaStorageId;
      const mediaLink = await ctx.storage.getUrl(mediaStorageId);
      if (!mediaLink) throw new Error("No se pudo obtener el archivo adjunto");

      providerMessageId = await sendWhatsAppMedia({
        contactId,
        mediaType,
        mediaLink,
        caption: content || undefined,
        filename: args.filename,
        credentials: await loadWhatsappCredentials(ctx),
      });
      persistedMediaUrl = mediaLink;
    } else {
      if (!content) throw new Error("Mensaje vacío");
      providerMessageId = await sendWhatsAppText({
        contactId,
        content,
        credentials: await loadWhatsappCredentials(ctx),
      });
    }

    if (!providerMessageId) throw new Error("YCLOUD no está configurado");

    const outbound = await ctx.runMutation(internal.ycloudState.addOutboundMessage, {
      contactId,
      content: content || (mediaType === "image" ? "Imagen" : mediaType === "audio" ? "Audio" : mediaType === "document" ? "Documento" : "Archivo"),
      providerMessageId,
      mediaUrl: persistedMediaUrl,
      mediaStorageId,
      mediaType,
      replyToMessageId: args.replyToMessageId,
    });

    await ctx.runMutation(internal.conversationState.updateLastMessage, {
      contactId,
      direction: "OUTBOUND",
      content: content || "",
      mediaType,
      createdAt: (outbound as { createdAt?: number }).createdAt ?? Date.now(),
    });

    await ctx.runMutation(internal.ycloudState.setHandoffMutation, {
      contactId,
      muted: true,
      updatedBy: userId,
    });

    // El asesor ya respondió: limpia la alerta de "requiere atención humana".
    await ctx.runMutation(internal.conversationState.clearHumanFlagByContact, { contactId });

    return { providerMessageId };
  },
});
