import { ConvexError, v } from "convex/values";
import { anyApi } from "convex/server";
import { action, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { isAdmin, requireAdmin } from "./authz";
import {
  buildWebhookUrl,
  interpretVerifyResponse,
  maskSecret,
  normalizeWhatsappNumber,
  validateWhatsappNumber,
} from "./whatsappConfig.helpers";

// Endpoint de solo lectura: sirve para comprobar que la API Key es válida
// sin enviarle un mensaje a nadie.
const YCLOUD_PHONE_NUMBERS_URL = "https://api.ycloud.com/v2/whatsapp/phoneNumbers";

/**
 * Credenciales efectivas: lo guardado en el panel manda sobre las variables de
 * entorno, para que cambiar el número no requiera un despliegue.
 */
export const getCredentials = internalQuery({
  args: {},
  handler: async (ctx) => {
    const row = await ctx.db.query("whatsappConfig").first();
    return {
      apiKey: row?.apiKey?.trim() || process.env.YCLOUD_API_KEY || undefined,
      phoneNumber: row?.phoneNumber?.trim() || process.env.YCLOUD_PHONE_NUMBER || undefined,
      webhookSecret: row?.webhookSecret?.trim() || process.env.WEBHOOK_SECRET || undefined,
    };
  },
});

/**
 * Datos para la pantalla de configuración. NUNCA devuelve la API Key ni el
 * secreto en claro: solo una versión enmascarada.
 */
export const getSettings = query({
  args: {},
  handler: async (ctx) => {
    // Devuelve null en lugar de lanzar: así la pantalla puede mostrar un aviso
    // en vez de romperse para quien no es administrador.
    if (!(await isAdmin(ctx))) return null;

    const row = await ctx.db.query("whatsappConfig").first();
    const status = await ctx.db.query("ycloudStatus").first();

    // Evidencia real de que las credenciales sirven: el último mensaje que
    // YCloud aceptó de nuestra parte.
    const lastOutboundOk = await ctx.db
      .query("outboundQueue")
      .withIndex("by_status", (q) => q.eq("status", "done"))
      .order("desc")
      .first();

    const apiKey = row?.apiKey?.trim() || process.env.YCLOUD_API_KEY || "";
    const phoneNumber = row?.phoneNumber?.trim() || process.env.YCLOUD_PHONE_NUMBER || "";
    const webhookSecret = row?.webhookSecret?.trim() || process.env.WEBHOOK_SECRET || "";

    return {
      phoneNumber,
      apiKeyMasked: maskSecret(apiKey),
      hasApiKey: Boolean(apiKey),
      webhookSecretMasked: maskSecret(webhookSecret),
      hasWebhookSecret: Boolean(webhookSecret),
      webhookUrl: buildWebhookUrl(process.env.CONVEX_SITE_URL),
      // true cuando el valor todavía viene de las variables de entorno
      usingEnvFallback: !row,
      updatedAt: row?.updatedAt ?? null,
      lastVerifiedAt: row?.lastVerifiedAt ?? null,
      lastVerifyOk: row?.lastVerifyOk ?? null,
      lastVerifyMessage: row?.lastVerifyMessage ?? null,
      receivingMessages: status?.connected ?? false,
      receivingSince: status?.connectedAt ?? null,
      lastOutboundOkAt: lastOutboundOk?.finishedAt ?? lastOutboundOk?._creationTime ?? null,
    };
  },
});

export const saveSettings = mutation({
  args: {
    phoneNumber: v.string(),
    // Vacío u omitido = "no cambiar": así el dueño puede cambiar solo el número
    // sin volver a escribir la llave.
    apiKey: v.optional(v.string()),
    webhookSecret: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireAdmin(ctx, "cambiar la conexión de WhatsApp");

    const phoneError = validateWhatsappNumber(args.phoneNumber);
    if (phoneError) throw new ConvexError(phoneError);

    const phoneNumber = normalizeWhatsappNumber(args.phoneNumber);
    const apiKey = args.apiKey?.trim();
    const webhookSecret = args.webhookSecret?.trim();

    const existing = await ctx.db.query("whatsappConfig").first();
    const now = Date.now();

    if (existing) {
      await ctx.db.patch(existing._id, {
        phoneNumber,
        ...(apiKey ? { apiKey } : {}),
        ...(webhookSecret ? { webhookSecret } : {}),
        updatedAt: now,
        updatedBy: userId,
        // El número o la llave cambiaron: la verificación anterior ya no aplica.
        lastVerifiedAt: undefined,
        lastVerifyOk: undefined,
        lastVerifyMessage: undefined,
      });
    } else {
      await ctx.db.insert("whatsappConfig", {
        phoneNumber,
        apiKey: apiKey || process.env.YCLOUD_API_KEY || undefined,
        webhookSecret: webhookSecret || process.env.WEBHOOK_SECRET || undefined,
        updatedAt: now,
        updatedBy: userId,
      });
    }

    return { ok: true, phoneNumber };
  },
});

export const recordVerification = internalMutation({
  args: {
    ok: v.boolean(),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.query("whatsappConfig").first();
    const now = Date.now();
    const patch = {
      lastVerifiedAt: now,
      lastVerifyOk: args.ok,
      lastVerifyMessage: args.message,
    };

    if (existing) {
      await ctx.db.patch(existing._id, patch);
    } else {
      await ctx.db.insert("whatsappConfig", { updatedAt: now, ...patch });
    }
  },
});

/** Comprueba contra YCloud que la API Key sirve. No envía ningún mensaje. */
export const verifyConnection = action({
  args: {},
  handler: async (ctx): Promise<{ ok: boolean; message: string }> => {
    const settings = await ctx.runQuery(anyApi.whatsappConfig.getSettings, {});
    if (!settings) {
      throw new ConvexError("Solo los administradores pueden probar la conexión de WhatsApp.");
    }

    const credentials = (await ctx.runQuery(anyApi.whatsappConfig.getCredentials, {})) as {
      apiKey?: string;
      phoneNumber?: string;
    };

    if (!credentials.apiKey || !credentials.phoneNumber) {
      const message = "Faltan datos: escriba el número de WhatsApp y la API Key de YCloud.";
      await ctx.runMutation(anyApi.whatsappConfig.recordVerification, { ok: false, message });
      return { ok: false, message };
    }

    let result: { ok: boolean; message: string };
    try {
      const res = await fetch(YCLOUD_PHONE_NUMBERS_URL, {
        method: "GET",
        headers: { "X-API-Key": credentials.apiKey },
      });
      const interpreted = interpretVerifyResponse(res.status);
      result = { ok: interpreted.outcome === "ok", message: interpreted.message };
    } catch (error) {
      result = {
        ok: false,
        message:
          error instanceof Error
            ? `No se pudo contactar a YCloud: ${error.message}`
            : "No se pudo contactar a YCloud.",
      };
    }

    await ctx.runMutation(anyApi.whatsappConfig.recordVerification, result);
    return result;
  },
});
