import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";

// ── Numeración consecutiva de solicitudes ─────────────────────────
// Los radicados dejaron de ser códigos largos aleatorios (REQ-XXXXXX):
// ahora son consecutivos empezando en "0001".

export const APPLICATION_NUMBER_COUNTER = "requestApplicationNumber";
const APPLICATION_NUMBER_PAD = 4;

/** Convierte un consecutivo (1, 2, 3...) en el radicado visible ("0001"). */
export function formatApplicationNumber(sequence: number): string {
  const safe = Number.isFinite(sequence) ? Math.max(1, Math.floor(sequence)) : 1;
  return String(safe).padStart(APPLICATION_NUMBER_PAD, "0");
}

/**
 * Candidatos de búsqueda para un número escrito por el usuario.
 * Acepta la numeración nueva ("1", "0001", "solicitud 12") y la
 * histórica ("REQ-219810", "219810").
 */
export function buildApplicationNumberCandidates(raw: string): string[] {
  const text = (raw ?? "").trim();
  if (!text) return [];

  const candidates: string[] = [];
  const push = (value: string) => {
    const clean = value.trim();
    if (clean && !candidates.includes(clean)) candidates.push(clean);
  };

  const legacy = text.match(/req\s*[-–—]?\s*(\d+)/i);
  if (legacy?.[1]) {
    push(`REQ-${legacy[1]}`);
    push(formatApplicationNumber(Number(legacy[1])));
    return candidates;
  }

  const digits = text.replace(/[^\d]/g, "");
  if (digits) {
    push(formatApplicationNumber(Number(digits)));
    push(digits);
    push(`REQ-${digits}`);
    return candidates;
  }

  push(text.toUpperCase());
  return candidates;
}

/**
 * Reserva el siguiente radicado consecutivo. Debe llamarse dentro de una
 * mutación (Convex serializa las transacciones, así que el contador es seguro).
 * Salta números ya usados por datos históricos o migrados.
 */
export async function nextApplicationNumber(ctx: MutationCtx): Promise<string> {
  const counter = await ctx.db
    .query("counters")
    .withIndex("by_name", (q) => q.eq("name", APPLICATION_NUMBER_COUNTER))
    .first();

  let sequence = (counter?.value ?? 0) + 1;
  let applicationNumber = formatApplicationNumber(sequence);

  // Evita colisiones con radicados ya existentes (datos migrados o manuales).
  while (
    await ctx.db
      .query("requests")
      .withIndex("by_applicationNumber", (q) => q.eq("applicationNumber", applicationNumber))
      .first()
  ) {
    sequence += 1;
    applicationNumber = formatApplicationNumber(sequence);
  }

  if (counter) {
    await ctx.db.patch(counter._id, { value: sequence });
  } else {
    await ctx.db.insert("counters", { name: APPLICATION_NUMBER_COUNTER, value: sequence });
  }

  return applicationNumber;
}

// ── Evidencia de entrega ──────────────────────────────────────────

function isTruthyFieldValue(value: unknown): boolean {
  if (value === true || value === 1) return true;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "1" || normalized === "si" || normalized === "sí";
  }
  return false;
}

/**
 * Servicios que SIEMPRE se radican: no se le pregunta al usuario, el chat le
 * informa que el radicado y el sello de recibido son obligatorios.
 */
export const ALWAYS_REQUIRES_FILING_SERVICE_CODES = new Set([
  "medical_accounts_filing", // Radicación de Cuentas Médicas
]);

export async function requestRequiresFilingPhoto(
  ctx: QueryCtx,
  requestId: Id<"requests">
): Promise<boolean> {
  const request = await ctx.db.get(requestId);
  if (!request) return false;

  const service = await ctx.db.get(request.serviceId);
  if (service?.code && ALWAYS_REQUIRES_FILING_SERVICE_CODES.has(service.code)) {
    return true;
  }

  const rows = await ctx.db
    .query("requestData")
    .withIndex("by_request", (q) => q.eq("requestId", requestId))
    .collect();

  for (const row of rows) {
    const field = await ctx.db.get(row.fieldId);
    const code = field?.code?.toLowerCase() ?? "";
    if (code.includes("requires_filing") && isTruthyFieldValue(row.value)) {
      return true;
    }
  }

  return false;
}
