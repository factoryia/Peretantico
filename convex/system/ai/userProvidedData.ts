// Comprueba que los datos de la solicitud (documento, pago, campos) los haya dado el
// cliente en el chat y no el modelo. El prompt ya prohíbe inventarlos, pero solo
// una verificación en el servidor lo garantiza.

import { anyApi, type FunctionReference } from "convex/server";

export type ChatMessage = { direction?: string; content?: string };

// Suficiente para los formularios más largos (17 campos, con reintentos).
// Es el máximo que devuelve ycloudState.listRecentMessages.
export const CHAT_HISTORY_LIMIT = 200;

function normalize(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Devuelve los 10 dígitos del teléfono (sin indicativo +57), o null si no es válido. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith("57")) return digits.slice(2);
  return null;
}

const DOCUMENT_CONTEXT =
  /(numero|tipo) de documento|documento de identidad|identificacion|cedula|pasaporte|tarjeta de identidad|\b(cc|ti|ce|nit)\b|\bcc\d/;
// Ninguna cédula tiene 10 dígitos y empieza por 3: es un celular.
const MOBILE_PHONE = /^3\d{9}$/;

/**
 * true si el cliente escribió ese número (con o sin puntos y espacios) como su
 * documento: al pedírselo el bot, o nombrándolo en el mismo mensaje.
 */
export function userProvidedDocument(documentNumber: string, messages: ChatMessage[]): boolean {
  const chars = normalize(documentNumber).replace(/[^a-z0-9]/g, "");
  if (!chars || MOBILE_PHONE.test(chars)) return false;
  // Los bordes evitan aceptar un fragmento de otro número (p. ej. del teléfono).
  const edge = /^\d+$/.test(chars) ? "\\d" : "[a-z0-9]";
  const pattern = new RegExp(`(?<!${edge})${chars.split("").join("[\\s.,-]*")}(?!${edge})`);

  let documentRequested = false;
  for (const message of messages) {
    const content = normalize(message.content ?? "");
    const mentionsDocument = DOCUMENT_CONTEXT.test(content);
    if (message.direction !== "INBOUND") documentRequested = mentionsDocument;
    else if ((documentRequested || mentionsDocument) && pattern.test(content)) return true;
  }
  return false;
}

// Palabras de las etiquetas: que coincidan no prueba que el cliente diera el dato.
const LABEL_WORDS = new Set(["nombre", "telefono", "direccion", "numero", "campo", "valor", "dato", "input", "usuario", "del", "cliente"]);
const DECLINED = /^(no|ninguno|ninguna|sin|n\/a)\b/;

function tokenize(text: string): string[] {
  return (normalize(text).match(/\d+|[a-z]{3,}/g) ?? []).filter((token) => !LABEL_WORDS.has(token));
}

/**
 * true si al menos la mitad del valor aparece en lo que escribió el cliente o en
 * sus datos registrados. Tolera que el modelo corrija o complete la redacción.
 */
export function userProvidedText(value: string, messages: ChatMessage[], knownTexts: string[] = []): boolean {
  if (DECLINED.test(normalize(value).trim())) return true;
  const tokens = tokenize(value);
  // Sin palabras que comparar solo se rechaza si era pura etiqueta ("nombre", "input del usuario").
  if (tokens.length === 0) return !/[a-z]{3,}/.test(normalize(value));

  const sources = [...messages.filter((m) => m.direction === "INBOUND").map((m) => m.content ?? ""), ...knownTexts];
  const written = new Set(sources.flatMap(tokenize));
  const digits = sources.map((source) => source.replace(/\D/g, ""));
  const found = tokens.filter(
    (token) => written.has(token) || (/^\d{5,}$/.test(token) && digits.some((source) => source.includes(token)))
  );
  return found.length * 2 >= tokens.length;
}

type PaymentFamily = "cash" | "transfer" | "delivery" | "card";

const PAYMENT_PATTERNS: Record<PaymentFamily, RegExp> = {
  cash: /\b(efectivo|cash)\b/,
  transfer: /\b(transferencia|transferir|transfiero|transfer|consignacion|nequi|daviplata|bancolombia)\b/,
  delivery: /\b(contra\s?-?\s?entrega|delivery)\b/,
  card: /\b(tarjeta|card)\b/,
};

/** Métodos de pago mencionados, en orden de aparición. */
function mentionedPayments(text: string): PaymentFamily[] {
  const normalized = normalize(text);
  return (Object.keys(PAYMENT_PATTERNS) as PaymentFamily[])
    .map((family) => ({ family, index: normalized.search(PAYMENT_PATTERNS[family]) }))
    .filter(({ index }) => index >= 0)
    .sort((a, b) => a.index - b.index)
    .map(({ family }) => family);
}

const AFFIRMATIVE = /^\W*(si|sip|correcto|confirmo|confirmado|de acuerdo|ok|okay|listo|dale|claro|todo|esta bien|perfecto)\b/;
const REQUEST_COMPLETED = /hemos recibido la informacion/;

/**
 * true si el método de pago lo definió el cliente: porque lo escribió, porque
 * eligió su número en una lista, o porque confirmó un mensaje que mostraba solo ese.
 * Manda la última elección, y no cuentan las de solicitudes anteriores.
 */
export function userChosePayment(paymentMethod: string, messages: ChatMessage[]): boolean {
  const [expected] = mentionedPayments(paymentMethod);
  if (!expected) return false;

  let chosen: PaymentFamily[] = [];
  let offered: PaymentFamily[] = [];
  for (const message of messages) {
    const content = message.content ?? "";
    if (message.direction !== "INBOUND") {
      if (REQUEST_COMPLETED.test(normalize(content))) chosen = [];
      offered = mentionedPayments(content);
      continue;
    }

    const written = mentionedPayments(content);
    const option = content.match(/^\D*([1-9])\D*$/);
    const picked = option ? offered[Number(option[1]) - 1] : undefined;
    if (written.length > 0) chosen = written;
    else if (offered.length > 1 && picked) chosen = [picked];
    else if (offered.length === 1 && AFFIRMATIVE.test(normalize(content))) chosen = offered;
  }
  return chosen.includes(expected);
}

type EvidenceCtx = {
  runQuery: (query: FunctionReference<"query">, args: Record<string, unknown>) => Promise<unknown>;
};

/** Carga lo que el cliente escribió y lo que ya se sabe de él, para verificar sus datos. */
export async function loadUserEvidence(
  ctx: EvidenceCtx,
  contactId: string
): Promise<{ messages: ChatMessage[]; knownTexts: string[] }> {
  const messages = (await ctx.runQuery(anyApi.ycloudState.listRecentMessages, {
    contactId,
    limit: CHAT_HISTORY_LIMIT,
  })) as ChatMessage[];
  const session = (await ctx.runQuery(anyApi.whatsappBotState.getSessionByContact, { contactId })) as {
    profileId?: string;
  } | null;
  const profile = session?.profileId
    ? ((await ctx.runQuery(anyApi.profiles.get, { id: session.profileId })) as Record<string, unknown> | null)
    : null;
  const knownTexts = [contactId, profile?.fullName, profile?.phoneNumber, profile?.address, profile?.documentNumber, profile?.email]
    .filter((text): text is string => typeof text === "string");
  return { messages, knownTexts };
}
