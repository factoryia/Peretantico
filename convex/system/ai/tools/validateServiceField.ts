import { createTool } from "@convex-dev/agent";
import { jsonSchema } from "ai";
import { anyApi } from "convex/server";
import type { Id } from "../../../_generated/dataModel";
import { getFieldFileConstraints } from "../../requestFlow";
import { loadUserEvidence, normalizePhone, userProvidedText } from "../userProvidedData";

function normalizeForMatch(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseBoolean(raw: string): boolean | null {
  const t = normalizeForMatch(raw);
  if (!t) return null;
  if (t === "si" || t === "sí" || t === "s" || t === "yes" || t === "y" || t === "true") return true;
  if (t === "no" || t === "n" || t === "false") return false;
  return null;
}

function parseNormalizedDate(raw: string): string | null {
  const trimmed = raw.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const year = Number(y);
    const month = Number(m);
    const day = Number(d);
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day) {
      return `${y}-${m}-${d}`;
    }
    return null;
  }

  const dmyMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const [, dRaw, mRaw, y] = dmyMatch;
    const year = Number(y);
    const month = Number(mRaw);
    const day = Number(dRaw);
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day) {
      return `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  return null;
}

function parseOptions(rawOptions: unknown): string[] {
  if (Array.isArray(rawOptions)) {
    const out: string[] = [];
    for (const item of rawOptions) {
      if (typeof item === "string") out.push(item);
      else if (typeof item === "number" || typeof item === "boolean") out.push(String(item));
      else if (typeof item === "object" && item !== null) {
        const maybe = item as { value?: unknown; label?: unknown };
        const v = typeof maybe.value === "string" ? maybe.value : undefined;
        const l = typeof maybe.label === "string" ? maybe.label : undefined;
        if (v) out.push(v);
        if (l && l !== v) out.push(l);
      }
    }
    return out.filter(Boolean);
  }
  if (typeof rawOptions === "string") {
    return rawOptions
      .split(/[\n,;]/g)
      .map((x) => x.trim())
      .filter(Boolean);
  }
  if (typeof rawOptions === "object" && rawOptions !== null && "items" in rawOptions) {
    const items = (rawOptions as { items?: unknown }).items;
    if (Array.isArray(items)) {
      const out: string[] = [];
      for (const item of items) {
        if (typeof item === "string") out.push(item);
        else if (typeof item === "number" || typeof item === "boolean") out.push(String(item));
        else if (typeof item === "object" && item !== null) {
          const maybe = item as { value?: unknown; label?: unknown };
          const v = typeof maybe.value === "string" ? maybe.value : undefined;
          const l = typeof maybe.label === "string" ? maybe.label : undefined;
          if (v) out.push(v);
          else if (l) out.push(l);
        }
      }
      return out.filter(Boolean);
    }
  }
  return [];
}

function matchesMimeType(contentType: string | undefined, acceptedMimeTypes?: string[]): boolean {
  if (!acceptedMimeTypes || acceptedMimeTypes.length === 0) return true;
  if (!contentType) return true;
  const clean = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!clean) return true;
  return acceptedMimeTypes.some((pattern) => {
    const norm = pattern.trim().toLowerCase();
    if (!norm || norm === "*/*") return true;
    if (norm.endsWith("/*")) {
      const prefix = norm.slice(0, -1);
      return clean.startsWith(prefix);
    }
    return clean === norm;
  });
}

function inferFilenameFromUrl(url: string, fallback: string): string {
  try {
    const parsed = new URL(url);
    const segment = parsed.pathname.split("/").filter(Boolean).pop();
    if (segment && segment.includes(".")) return decodeURIComponent(segment);
  } catch {
    // ignore malformed URL
  }
  return fallback;
}

type StoredFileEntry = {
  storageId: string;
  url: string;
  fileName: string;
  contentType?: string;
};

async function downloadAndStoreRemoteFile(args: {
  url: string;
  fileName: string;
  acceptedMimeTypes?: string[];
  storage: {
    store: (blob: Blob) => Promise<Id<"_storage">>;
    getUrl: (id: Id<"_storage">) => Promise<string | null>;
  };
}): Promise<{ ok: true; file: StoredFileEntry } | { ok: false; message: string }> {
  const headers: Record<string, string> = {};
  if (args.url.includes("ycloud.com") && process.env.YCLOUD_API_KEY) {
    headers["X-API-Key"] = process.env.YCLOUD_API_KEY;
  }

  let res: Response | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(args.url, Object.keys(headers).length ? { headers } : undefined);
    } catch (err) {
      console.warn("[validateServiceField] Error descargando archivo:", err);
      if (attempt === 0) continue;
      return {
        ok: false,
        message: "El proveedor está temporalmente no disponible para descargar el archivo. Por favor reenvía el archivo.",
      };
    }

    if (res.ok) break;

    if (res.status === 403) {
      return {
        ok: false,
        message: "El enlace del archivo venció. Por favor vuelve a enviar el archivo.",
      };
    }

    if (res.status === 404) {
      return {
        ok: false,
        message: "No encontré ese archivo en el proveedor. Por favor reenvía el archivo.",
      };
    }

    const isTransient = res.status === 429 || res.status >= 500;
    if (attempt === 0 && isTransient) {
      continue;
    }

    if (res.status === 429 || res.status >= 500) {
      return {
        ok: false,
        message: "El proveedor está temporalmente no disponible para descargar el archivo. Por favor intenta de nuevo en unos segundos.",
      };
    }

    return {
      ok: false,
      message: "No pude descargar el archivo adjunto. Por favor reenvía el archivo.",
    };
  }

  if (!res || !res.ok) {
    return {
      ok: false,
      message: "No pude descargar el archivo adjunto. Por favor reenvía el archivo.",
    };
  }

  const contentType = res.headers.get("content-type") ?? undefined;
  if (!matchesMimeType(contentType, args.acceptedMimeTypes)) {
    return {
      ok: false,
      message: `El formato del archivo (${contentType ?? "desconocido"}) no es compatible. Envía un archivo en formato permitido (PDF o imagen).`,
    };
  }

  const arrayBuffer = await res.arrayBuffer();
  const blob = new Blob([arrayBuffer], contentType ? { type: contentType } : undefined);
  const storageId = await args.storage.store(blob);
  const storedUrl = (await args.storage.getUrl(storageId)) ?? "";

  return {
    ok: true,
    file: {
      storageId: String(storageId),
      url: storedUrl,
      fileName: args.fileName || inferFilenameFromUrl(args.url, "archivo"),
      contentType,
    },
  };
}

/**
 * El modelo a veces valida aquí el nombre y el teléfono del cliente antes de que
 * exista un servicio elegido. Responder "campo no encontrado" hacía que el bot
 * rechazara teléfonos válidos, así que esos datos se validan por lo que son.
 */
function validateWithoutService(fieldId: string, raw: string) {
  const fieldName = normalizeForMatch(fieldId);
  const phone = normalizePhone(raw);
  const looksLikePhone = !fieldName && phone !== null && /^[+\d\s().-]+$/.test(raw);
  if (looksLikePhone || /tel|phone|celular|movil/.test(fieldName)) {
    return phone
      ? { ok: true, normalizedValue: phone }
      : { ok: false, message: "El teléfono debe tener 10 dígitos." };
  }
  if (/nombre|name/.test(fieldName) && /\p{L}{2,}/u.test(raw)) {
    return { ok: true, normalizedValue: raw };
  }
  return {
    ok: false,
    invalidReference: true,
    message:
      "serviceId o fieldId no existen. El dato del usuario NO es inválido: no le pidas corregirlo. Si ya eligió servicio, usa los IDs de getServiceFields; si no, continúa con el siguiente paso.",
  };
}

export const validateServiceField = createTool({
  description:
    "Valida y normaliza el valor de un campo de un servicio YA elegido (texto, número, fecha, sí/no, selección o archivos PDF/imágenes/documentos). Requiere los IDs que entrega getServiceFields. No la uses para el nombre o teléfono iniciales del cliente.",
  args: jsonSchema<{
    serviceId: string;
    fieldId: string;
    value: string;
    mediaStorageId?: string;
    mediaStorageIds?: string[];
    mediaUrl?: string;
    mediaUrls?: string[];
    fileName?: string;
    mediaFilename?: string;
    fileNames?: string[];
  }>({
    type: "object",
    properties: {
      serviceId: { type: "string", description: "ID del servicio" },
      fieldId: { type: "string", description: "ID del campo del servicio" },
      value: { type: "string", description: "Valor en texto enviado por el usuario" },
      mediaStorageId: { type: "string", description: "ID del archivo en Convex Storage (ya descargado)" },
      mediaStorageIds: {
        type: "array",
        items: { type: "string" },
        description: "Lista de IDs en Convex Storage cuando el usuario envió múltiples archivos",
      },
      mediaUrl: { type: "string", description: "URL del archivo solo si no existe mediaStorageId" },
      mediaUrls: {
        type: "array",
        items: { type: "string" },
        description: "Lista de URLs de archivos solo si no existen mediaStorageIds",
      },
      fileName: { type: "string", description: "Nombre del archivo" },
      mediaFilename: { type: "string", description: "Nombre original del archivo" },
      fileNames: {
        type: "array",
        items: { type: "string" },
        description: "Nombres de archivos cuando se envían múltiples",
      },
    },
    required: ["serviceId", "fieldId", "value"],
    additionalProperties: false,
  }),
  handler: async (ctx, args) => {
    const serviceId = args.serviceId.trim();
    const fieldId = args.fieldId.trim();
    const raw = (args.value ?? "").trim();
    const singleStorageId = (args.mediaStorageId ?? "").trim();
    const storageIdList = Array.isArray(args.mediaStorageIds)
      ? args.mediaStorageIds.map((id) => String(id ?? "").trim()).filter(Boolean)
      : [];
    const singleMediaUrl = (args.mediaUrl ?? "").trim();
    const mediaUrlList = Array.isArray(args.mediaUrls)
      ? args.mediaUrls.map((u) => String(u ?? "").trim()).filter(Boolean)
      : [];
    const singleFileName = (args.fileName ?? args.mediaFilename ?? "").trim();
    const fileNameList = Array.isArray(args.fileNames)
      ? args.fileNames.map((n) => String(n ?? "").trim())
      : [];

    if (!serviceId || !fieldId) return validateWithoutService(fieldId, raw);

    // services.get lanza un error si el ID no tiene formato de Convex (p. ej. "logistica").
    const service = (await ctx.runQuery(anyApi.services.get, {
      id: serviceId as Id<"services">,
    }).catch(() => null)) as
      | {
          fields?: Array<{
            _id: Id<"serviceFields">;
            name?: string;
            type?: string;
            required?: boolean;
            options?: unknown;
            settings?: unknown;
            multiple?: boolean;
          }>;
        }
      | null;
    if (!service) return validateWithoutService(fieldId, raw);
    const field = (service.fields || []).find((f) => String(f._id) === fieldId);
    if (!field) return { ok: false, message: "No encontré ese campo para el servicio." };

    const type = String(field.type ?? "Text");
    const required = Boolean(field.required);

    if (type === "File") {
      const constraints = getFieldFileConstraints(field.settings);
      const storageCtx = ctx as unknown as {
        storage: {
          store: (blob: Blob) => Promise<Id<"_storage">>;
          getUrl: (id: Id<"_storage">) => Promise<string | null>;
        };
      };

      const effectiveStorageIds = storageIdList.length > 0
        ? storageIdList
        : singleStorageId
          ? [singleStorageId]
          : [];
      const effectiveMediaUrls = mediaUrlList.length > 0
        ? mediaUrlList
        : singleMediaUrl
          ? [singleMediaUrl]
          : [];

      const incomingCount = effectiveStorageIds.length > 0 ? effectiveStorageIds.length : effectiveMediaUrls.length;
      if (constraints.maxFiles && incomingCount > constraints.maxFiles) {
        return {
          ok: false,
          message: `Para "${field.name}" puedes adjuntar máximo ${constraints.maxFiles} ${
            constraints.maxFiles === 1 ? "archivo" : "archivos"
          }.`,
        };
      }

      if (!field.multiple && incomingCount > 1) {
        return {
          ok: false,
          message: `Para "${field.name}" solo puedes adjuntar 1 archivo.`,
        };
      }

      const storedFiles: StoredFileEntry[] = [];

      if (effectiveStorageIds.length > 0) {
        for (let i = 0; i < effectiveStorageIds.length; i++) {
          const sid = effectiveStorageIds[i];
          const storedUrl = await storageCtx.storage.getUrl(sid as Id<"_storage">);
          if (!storedUrl && required) {
            return { ok: false, message: "No pude acceder al archivo. Por favor reenvía el archivo." };
          }
          if (storedUrl || !required) {
            storedFiles.push({
              storageId: sid,
              url: storedUrl || "",
              fileName: fileNameList[i] || singleFileName || `archivo_${i + 1}`,
              contentType: undefined,
            });
          }
        }
      } else if (effectiveMediaUrls.length > 0) {
        for (let i = 0; i < effectiveMediaUrls.length; i++) {
          const url = effectiveMediaUrls[i];
          const fallbackName = fileNameList[i] || singleFileName || inferFilenameFromUrl(url, `archivo_${i + 1}`);
          const downloaded = await downloadAndStoreRemoteFile({
            url,
            fileName: fallbackName,
            acceptedMimeTypes: constraints.acceptedMimeTypes,
            storage: storageCtx.storage,
          });
          if (!downloaded.ok) {
            return downloaded;
          }
          storedFiles.push(downloaded.file);
        }
      }

      if (storedFiles.length === 0) {
        if (required) return { ok: false, message: "No encontré el archivo. Por favor reenvía el archivo." };
        return { ok: true, normalizedValue: "" };
      }

      const isMultiResponse = Boolean(
        field.multiple && (storageIdList.length > 0 || mediaUrlList.length > 0 || storedFiles.length > 1)
      );

      if (isMultiResponse) {
        return {
          ok: true,
          normalizedValue: storedFiles.map((f) => f.storageId),
          files: storedFiles,
        };
      }

      return {
        ok: true,
        normalizedValue: storedFiles[0].storageId,
        file: storedFiles[0],
      };
    }

    if (!raw) {
      if (required) return { ok: false, message: `El campo "${field.name}" es obligatorio.` };
      return { ok: true, normalizedValue: "" };
    }

    if (type === "Number") {
      const n = Number(raw.replace(",", "."));
      if (!Number.isFinite(n)) return { ok: false, message: `Para "${field.name}" necesito un número.` };
      return { ok: true, normalizedValue: n };
    }

    if (type === "Date") {
      const normalizedDate = parseNormalizedDate(raw);
      if (!normalizedDate) {
        return {
          ok: false,
          message: `Para "${field.name}" necesito una fecha válida en formato DD/MM/AAAA o AAAA-MM-DD.`,
        };
      }
      return { ok: true, normalizedValue: normalizedDate };
    }

    if (type === "Boolean") {
      const b = parseBoolean(raw);
      if (b === null) return { ok: false, message: `Para "${field.name}" responda Sí o No.` };
      return { ok: true, normalizedValue: b };
    }

    if (type === "Select") {
      const options = parseOptions(field.options);
      if (options.length === 0) return { ok: true, normalizedValue: raw };
      const normRaw = normalizeForMatch(raw);
      const match = options.find((o) => normalizeForMatch(o) === normRaw) ?? null;
      if (match) return { ok: true, normalizedValue: match };
      return {
        ok: false,
        message: `Para "${field.name}", elija una opción válida: ${options.join(", ")}.`,
      };
    }

    const contactId = (ctx.userId ?? "").trim();
    if (contactId) {
      const { messages, knownTexts } = await loadUserEvidence(ctx, contactId);
      if (!userProvidedText(raw, messages, knownTexts)) {
        return {
          ok: false,
          message: `El usuario no ha dado el dato "${field.name}". No lo inventes: pídeselo y espera su respuesta. Si ya lo dio, usa sus palabras exactas.`,
          notProvidedByUser: true,
        };
      }
    }

    return { ok: true, normalizedValue: raw };
  },
});
