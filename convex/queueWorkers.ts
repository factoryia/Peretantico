import { internalAction } from "./_generated/server";
import { anyApi } from "convex/server";
import { internal } from "./_generated/api";

// ─── Inbound Queue Worker ─────────────────────────────────────────
// Processes one inbound message at a time from the queue.
// Handles locking, retries, dead-letter, and metrics.

export const processInboundQueue = internalAction({
  args: {},
  handler: async (ctx) => {
    const internalAny = anyApi;

    // 1. Check if there are items still in debounce window
    const debounceDelay = await ctx.runQuery(internalAny.queue.getPendingInboundDebounceDelay, {});
    if (debounceDelay !== null && debounceDelay > 0) {
      // Schedule retry after debounce expires
      await ctx.scheduler.runAfter(debounceDelay + 500, internal.queueWorkers.processInboundQueue);
      return { processed: false, reason: "debounce active", retryAfterMs: debounceDelay + 500 };
    }

    // 2. Get next pending item (past debounce window)
    const item = await ctx.runQuery(internalAny.queue.getNextPendingInbound, {});
    if (!item) return { processed: false, reason: "no pending items" };

    // 3. Mark as processing
    await ctx.runMutation(internalAny.queue.markInboundProcessing, { id: item._id });

    const startedAt = Date.now();

    try {
      // 4. Use batched text if available, otherwise use original text
      const effectiveText = item.batchedText || item.text;

      // 5. Download ALL batched media (PDFs, images, docs, audio, video) with 1 retry on transient errors
      const mediaStorageIds: string[] = [];
      const mediaFilenames: string[] = [];

      const { apiKey: mediaApiKey } = (await ctx.runQuery(
        internalAny.whatsappConfig.getCredentials,
        {}
      )) as { apiKey?: string };

      const inferMimeType = (filename: string, rawContentType?: string | null): string | undefined => {
        const clean = rawContentType?.split(";")[0]?.trim().toLowerCase();
        if (clean && clean !== "application/octet-stream" && clean !== "binary/octet-stream") {
          return clean;
        }
        const ext = filename.split(".").pop()?.trim().toLowerCase();
        const extMap: Record<string, string> = {
          pdf: "application/pdf",
          jpg: "image/jpeg",
          jpeg: "image/jpeg",
          png: "image/png",
          webp: "image/webp",
          gif: "image/gif",
          heic: "image/heic",
          doc: "application/msword",
          docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          xls: "application/vnd.ms-excel",
          xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          ppt: "application/vnd.ms-powerpoint",
          pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
          txt: "text/plain",
          csv: "text/csv",
          mp3: "audio/mpeg",
          ogg: "audio/ogg",
          wav: "audio/wav",
          mp4: "video/mp4",
        };
        return (ext && extMap[ext]) || clean || undefined;
      };

      const downloadMediaWithRetry = async (url: string, filename: string): Promise<string | null> => {
        const headers: Record<string, string> = {};
        if (mediaApiKey) headers["X-API-Key"] = mediaApiKey;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const res = await fetch(url, { headers });
            if (res.ok) {
              const contentType = inferMimeType(filename, res.headers.get("content-type"));
              const arrayBuffer = await res.arrayBuffer();
              const blob = new Blob([arrayBuffer], contentType ? { type: contentType } : undefined);
              const storageId = await ctx.storage.store(blob);
              return String(storageId);
            }
            if (attempt === 0 && (res.status === 429 || res.status >= 500)) {
              await new Promise((resolve) => setTimeout(resolve, 400));
              continue;
            }
            console.warn(`[queue-worker] Media download failed status=${res.status} url=${url}`);
            return null;
          } catch (err) {
            if (attempt === 0) {
              await new Promise((resolve) => setTimeout(resolve, 400));
              continue;
            }
            console.warn(`[queue-worker] Failed to download media: ${err}`);
            return null;
          }
        }
        return null;
      };

      const batchedUrls = (item.batchedMediaUrls ?? []) as string[];
      const batchedTypes = (item.batchedMediaTypes ?? []) as string[];
      const batchedNames = (item.batchedMediaFilenames ?? []) as string[];

      const seenUrls = new Set<string>();
      const mediaCandidates: Array<{ url: string; filename: string }> = [];

      for (let i = 0; i < batchedUrls.length; i++) {
        const u = batchedUrls[i];
        if (!u || seenUrls.has(u)) continue;
        seenUrls.add(u);
        mediaCandidates.push({
          url: u,
          filename: batchedNames[i] || item.mediaFilename || "archivo",
        });
      }

      if (item.mediaUrl && !seenUrls.has(item.mediaUrl) && !item.mediaStorageId) {
        seenUrls.add(item.mediaUrl);
        mediaCandidates.push({
          url: item.mediaUrl,
          filename: item.mediaFilename || "archivo",
        });
      }

      if (item.mediaStorageId) {
        mediaStorageIds.push(String(item.mediaStorageId));
        mediaFilenames.push(item.mediaFilename || "archivo");
      }

      for (let i = 0; i < mediaCandidates.length; i++) {
        const candidate = mediaCandidates[i];
        const storageId = await downloadMediaWithRetry(candidate.url, candidate.filename);
        if (storageId) {
          mediaStorageIds.push(storageId);
          mediaFilenames.push(candidate.filename);
          console.log(`[queue-worker] Downloaded media ${i + 1}: ${storageId} (${candidate.filename})`);
        }
      }

      // 6. Delegate to the existing ycloudBot processor
      await ctx.runAction(internal.ycloudBot.processInboundMessage, {
        eventId: item.eventId,
        contactId: item.contactId,
        customerName: item.customerName,
        text: effectiveText,
        mediaUrl: undefined, // Already downloaded
        mediaId: undefined,
        mediaType: (batchedTypes.length > 0 ? batchedTypes[0] : item.mediaType) as
          | "image"
          | "video"
          | "audio"
          | "document"
          | undefined,
        mediaFilename: mediaFilenames[0] ?? item.mediaFilename,
        mediaFilenames: mediaFilenames.length > 0 ? mediaFilenames : undefined,
        mediaStorageIds: mediaStorageIds.length > 0 ? mediaStorageIds : undefined,
        attempt: 0,
        skipInboundPersist: true,
      });

      // 6. Mark done
      await ctx.runMutation(internalAny.queue.markInboundDone, { id: item._id });

      // 7. Update metrics
      const period = await ctx.runQuery(internalAny.queue.getCurrentPeriod);
      if (period) {
        await ctx.runMutation(internalAny.queue.initMetricPeriod, { period });
        await ctx.runMutation(internalAny.queue.incrementMetric, {
          period,
          field: "inboundProcessed",
        });
      }

      // 8. Trigger outbound worker in case replies were queued
      await ctx.scheduler.runAfter(0, internal.queueWorkers.processOutboundQueue);

      // 9. Trigger next inbound item (chain processing)
      await ctx.scheduler.runAfter(0, internal.queueWorkers.processInboundQueue);

      const elapsed = Date.now() - startedAt;
      return { processed: true, itemId: item._id, elapsedMs: elapsed };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);

      // 10. Handle error (retry or dead-letter)
      const result = await ctx.runMutation(internalAny.queue.markInboundError, {
        id: item._id,
        error: errorMessage,
      });

      // 11. Update metrics
      const period = await ctx.runQuery(internalAny.queue.getCurrentPeriod);
      if (period) {
        await ctx.runMutation(internalAny.queue.initMetricPeriod, { period });
        await ctx.runMutation(internalAny.queue.incrementMetric, {
          period,
          field: "inboundErrored",
        });
      }

      // 12. If dead, move to dead letter queue
      if (result.dead) {
        await ctx.runMutation(internalAny.queue.moveToDeadLetter, {
          sourceTable: "inboundQueue",
          sourceId: String(item._id),
          eventId: item.eventId,
          contactId: item.contactId,
          payload: {
            contactId: item.contactId,
            text: item.batchedText || item.text,
            mediaType: item.mediaType,
            mediaUrl: item.mediaUrl,
          },
          error: errorMessage,
          attempts: item.attempts,
          firstEnqueuedAt: item.enqueuedAt,
        });

        if (period) {
          await ctx.runMutation(internalAny.queue.incrementMetric, {
            period,
            field: "inboundDead",
          });
        }

        console.error(
          `[inbound-queue] Message dead-lettered: eventId=${item.eventId} contactId=${item.contactId} error=${errorMessage}`
        );
      } else {
        console.warn(
          `[inbound-queue] Error processing item ${item._id}, requeuing (attempt ${item.attempts + 1})`
        );

        // Schedule retry after backoff
        if (result.nextRetryAt) {
          const delayMs = result.nextRetryAt - Date.now();
          if (delayMs > 0) {
            await ctx.scheduler.runAfter(delayMs, internal.queueWorkers.processInboundQueue);
          }
        }
      }

      return { processed: false, error: errorMessage, requeued: result.requeued };
    }
  },
});

// ─── Outbound Queue Worker ────────────────────────────────────────
// Sends WhatsApp messages from the outbound queue.

export const processOutboundQueue = internalAction({
  args: {},
  handler: async (ctx) => {
    const internalAny = anyApi;

    // 1. Get next pending item
    const item = await ctx.runQuery(internalAny.queue.getNextPendingOutbound, {});
    if (!item) return { processed: false, reason: "no pending items" };

    // 2. Mark as processing
    await ctx.runMutation(internalAny.queue.markOutboundProcessing, { id: item._id });

    try {
      // 3. Send via YCloud API (credenciales del panel, con respaldo en env)
      const credentials = (await ctx.runQuery(internalAny.whatsappConfig.getCredentials, {})) as {
        apiKey?: string;
        phoneNumber?: string;
      };
      const apiKey = credentials.apiKey;
      const fromNumber = credentials.phoneNumber;

      if (!apiKey || !fromNumber) {
        throw new Error(
          "WhatsApp sin configurar: falta el número o la API Key de YCloud en Configuración."
        );
      }

      const toRaw = item.contactId.replace(/^whatsapp:/, "").trim().replace(/\s/g, "");
      const to = toRaw.startsWith("+") ? toRaw : `+${toRaw}`;
      const fromRaw = fromNumber.trim().replace(/\s/g, "");
      const from = fromRaw.startsWith("+") ? fromRaw : `+${fromRaw}`;

      const payload = JSON.stringify({
        from,
        to,
        type: "text",
        text: { body: item.content.trim() },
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
        throw new Error(data.message ?? data.status ?? res.statusText);
      }

      // 4. Mark done
      await ctx.runMutation(internalAny.queue.markOutboundDone, {
        id: item._id,
        providerMessageId: data.id,
      });

      // 5. Also persist to ycloudMessages for history
      await ctx.runMutation(internalAny.ycloudState.addOutboundMessage, {
        contactId: item.contactId,
        content: item.content,
        providerMessageId: data.id,
      });

      // 6. Update conversation last message
      await ctx.runMutation(internalAny.conversationState.updateLastMessage, {
        contactId: item.contactId,
        direction: "OUTBOUND",
        content: item.content,
        createdAt: Date.now(),
      });

      // 7. Update metrics
      const period = await ctx.runQuery(internalAny.queue.getCurrentPeriod);
      if (period) {
        await ctx.runMutation(internalAny.queue.initMetricPeriod, { period });
        await ctx.runMutation(internalAny.queue.incrementMetric, {
          period,
          field: "outboundProcessed",
        });
      }

      // 8. Process next outbound item
      await ctx.scheduler.runAfter(0, internal.queueWorkers.processOutboundQueue);

      return { processed: true, itemId: item._id, providerMessageId: data.id };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);

      // 9. Handle error (retry or dead-letter)
      const result = await ctx.runMutation(internalAny.queue.markOutboundError, {
        id: item._id,
        error: errorMessage,
      });

      // 10. Update metrics
      const period = await ctx.runQuery(internalAny.queue.getCurrentPeriod);
      if (period) {
        await ctx.runMutation(internalAny.queue.initMetricPeriod, { period });
        await ctx.runMutation(internalAny.queue.incrementMetric, {
          period,
          field: "outboundErrored",
        });
      }

      // 11. If dead, move to dead letter queue
      if (result.dead) {
        await ctx.runMutation(internalAny.queue.moveToDeadLetter, {
          sourceTable: "outboundQueue",
          sourceId: String(item._id),
          contactId: item.contactId,
          payload: {
            contactId: item.contactId,
            content: item.content,
          },
          error: errorMessage,
          attempts: item.attempts,
          firstEnqueuedAt: item.enqueuedAt,
        });

        if (period) {
          await ctx.runMutation(internalAny.queue.incrementMetric, {
            period,
            field: "outboundDead",
          });
        }

        console.error(
          `[outbound-queue] Message dead-lettered: contactId=${item.contactId} error=${errorMessage}`
        );
      } else {
        console.warn(
          `[outbound-queue] Error sending item ${item._id}, requeuing (attempt ${item.attempts + 1})`
        );

        // Schedule retry after backoff
        if (result.nextRetryAt) {
          const delayMs = result.nextRetryAt - Date.now();
          if (delayMs > 0) {
            await ctx.scheduler.runAfter(delayMs, internal.queueWorkers.processOutboundQueue);
          }
        }
      }

      return { processed: false, error: errorMessage, requeued: result.requeued };
    }
  },
});

// ─── Cleanup Worker ───────────────────────────────────────────────
// Runs periodically to clean up old queue items.

export const cleanupQueue = internalAction({
  args: {},
  handler: async (ctx) => {
    const internalAny = anyApi;

    // Clean done inbound items older than 24h
    const inboundResult = await ctx.runMutation(internalAny.queue.cleanupDoneInbound, {});

    // Clean done outbound items older than 24h
    const outboundResult = await ctx.runMutation(internalAny.queue.cleanupDoneOutbound, {});

    // Clean expired processing locks
    const locksResult = await ctx.runMutation(internalAny.queue.cleanupExpiredLocks, {});

    // Clean old processed events (heuristic: oldest first)
    const eventsResult = await ctx.runMutation(internalAny.queue.cleanupProcessedEvents, {
      limit: 500,
    });

    // Clean dead letters older than 7 days
    const deadResult = await ctx.runMutation(internalAny.queue.cleanupDeadLetters, {});

    return {
      inboundCleaned: inboundResult.deleted,
      outboundCleaned: outboundResult.deleted,
      locksCleaned: locksResult.deleted,
      eventsCleaned: eventsResult.deleted,
      deadCleaned: deadResult.deleted,
    };
  },
});
