// Lógica pura de la configuración de WhatsApp (YCloud).
// Se mantiene aparte para poder probarla sin levantar Convex.

/** Oculta un secreto dejando visibles solo los últimos 4 caracteres. */
export function maskSecret(value: string | undefined | null): string | null {
  const clean = (value ?? "").trim();
  if (!clean) return null;
  if (clean.length <= 4) return "••••";
  return `${"•".repeat(8)}${clean.slice(-4)}`;
}

/**
 * Normaliza el número de WhatsApp del negocio a formato internacional.
 * Un celular colombiano de 10 dígitos recibe el indicativo +57.
 */
export function normalizeWhatsappNumber(raw: string): string {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10 && digits.startsWith("3")) return `+57${digits}`;
  return `+${digits}`;
}

/** Valida el número antes de guardarlo. Devuelve el error, o null si está bien. */
export function validateWhatsappNumber(raw: string): string | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return "Escriba el número de WhatsApp del negocio.";
  if (digits.length < 10) return "El número debe tener al menos 10 dígitos, incluyendo el indicativo del país.";
  if (digits.length > 15) return "El número no puede tener más de 15 dígitos.";
  return null;
}

export type VerifyOutcome = "ok" | "invalid_key" | "unknown";

export interface VerifyResult {
  outcome: VerifyOutcome;
  message: string;
}

/**
 * Traduce la respuesta de YCloud a un resultado entendible.
 * Un código inesperado NO se reporta como "llave inválida": se marca como
 * no verificable, para no alarmar al dueño del negocio sin razón.
 */
export function interpretVerifyResponse(status: number): VerifyResult {
  if (status >= 200 && status < 300) {
    return { outcome: "ok", message: "Conexión verificada correctamente con YCloud." };
  }
  if (status === 401 || status === 403) {
    return {
      outcome: "invalid_key",
      message: "La API Key no es válida o no tiene permisos. Verifíquela en YCloud y vuelva a guardarla.",
    };
  }
  if (status === 429) {
    return {
      outcome: "unknown",
      message: "YCloud limitó las peticiones. Espere un momento y pruebe de nuevo.",
    };
  }
  if (status >= 500) {
    return {
      outcome: "unknown",
      message: "YCloud no respondió en este momento. Los datos quedaron guardados; pruebe de nuevo más tarde.",
    };
  }
  return {
    outcome: "unknown",
    message: `No se pudo comprobar la conexión (código ${status}). Los datos quedaron guardados.`,
  };
}

/** Arma la URL del webhook que se pega en YCloud. */
export function buildWebhookUrl(siteUrl: string | undefined | null): string | null {
  const base = (siteUrl ?? "").trim().replace(/\/+$/, "");
  if (!base) return null;
  return `${base}/webhooks/ycloud`;
}

export type ConnectionStatus = "verificada" | "funcionando" | "revisar" | "sin_verificar";

export interface ConnectionStatusResult {
  status: ConnectionStatus;
  label: string;
  detail: string;
}

/**
 * Estado que se muestra al dueño del negocio.
 *
 * "Sin verificar" solo debe aparecer cuando NO hay ninguna evidencia de que la
 * conexión sirva: ni una prueba manual, ni mensajes reales entrando o saliendo.
 * Si el WhatsApp está moviendo mensajes, decir "sin verificar" confunde.
 */
export function resolveConnectionStatus(args: {
  lastVerifyOk?: boolean | null;
  receivingMessages?: boolean | null;
  lastOutboundOkAt?: number | null;
}): ConnectionStatusResult {
  if (args.lastVerifyOk === true) {
    return {
      status: "verificada",
      label: "Conexión verificada",
      detail: "La última prueba con YCloud salió bien.",
    };
  }

  if (args.lastVerifyOk === false) {
    return {
      status: "revisar",
      label: "Revisar conexión",
      detail: "La última prueba con YCloud falló.",
    };
  }

  const hasOutbound = typeof args.lastOutboundOkAt === "number" && args.lastOutboundOkAt > 0;
  if (args.receivingMessages || hasOutbound) {
    return {
      status: "funcionando",
      label: "Funcionando",
      detail:
        hasOutbound && args.receivingMessages
          ? "WhatsApp está recibiendo y enviando mensajes."
          : hasOutbound
            ? "WhatsApp está enviando mensajes."
            : "WhatsApp está recibiendo mensajes.",
    };
  }

  return {
    status: "sin_verificar",
    label: "Sin verificar",
    detail: 'Todavía no se ha probado la conexión. Pulse "Probar conexión".',
  };
}
