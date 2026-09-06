import { describe, expect, it } from "vitest";
import {
  buildWebhookUrl,
  resolveConnectionStatus,
  interpretVerifyResponse,
  maskSecret,
  normalizeWhatsappNumber,
  validateWhatsappNumber,
} from "../../convex/whatsappConfig.helpers";

describe("maskSecret", () => {
  it("nunca revela la llave completa", () => {
    const masked = maskSecret("sk_live_abcdefgh1234");
    expect(masked).toBe("••••••••1234");
    expect(masked).not.toContain("abcdefgh");
  });

  it("enmascara por completo los valores muy cortos", () => {
    expect(maskSecret("ab")).toBe("••••");
  });

  it("devuelve null cuando no hay nada guardado", () => {
    expect(maskSecret("")).toBeNull();
    expect(maskSecret(undefined)).toBeNull();
    expect(maskSecret("   ")).toBeNull();
  });
});

describe("normalizeWhatsappNumber", () => {
  it("agrega el indicativo +57 a los celulares colombianos", () => {
    expect(normalizeWhatsappNumber("3101234567")).toBe("+573101234567");
    expect(normalizeWhatsappNumber("310 123 4567")).toBe("+573101234567");
  });

  it("respeta los números que ya traen indicativo", () => {
    expect(normalizeWhatsappNumber("+57 310 123 4567")).toBe("+573101234567");
    expect(normalizeWhatsappNumber("1 555 010 9999")).toBe("+15550109999");
  });
});

describe("validateWhatsappNumber", () => {
  it("acepta un número válido", () => {
    expect(validateWhatsappNumber("3101234567")).toBeNull();
  });

  it("rechaza vacíos y números demasiado cortos o largos", () => {
    expect(validateWhatsappNumber("")).toContain("Escriba el número");
    expect(validateWhatsappNumber("12345")).toContain("al menos 10");
    expect(validateWhatsappNumber("1234567890123456")).toContain("más de 15");
  });
});

describe("interpretVerifyResponse", () => {
  it("marca 2xx como conexión correcta", () => {
    expect(interpretVerifyResponse(200).outcome).toBe("ok");
  });

  it("solo culpa a la API Key cuando YCloud rechaza la autenticación", () => {
    expect(interpretVerifyResponse(401).outcome).toBe("invalid_key");
    expect(interpretVerifyResponse(403).outcome).toBe("invalid_key");
  });

  it("no acusa a la llave ante códigos inesperados", () => {
    for (const status of [404, 429, 500, 503]) {
      expect(interpretVerifyResponse(status).outcome).toBe("unknown");
    }
  });
});

describe("buildWebhookUrl", () => {
  it("arma la URL que se pega en YCloud", () => {
    expect(buildWebhookUrl("https://ejemplo.convex.site")).toBe(
      "https://ejemplo.convex.site/webhooks/ycloud"
    );
    expect(buildWebhookUrl("https://ejemplo.convex.site/")).toBe(
      "https://ejemplo.convex.site/webhooks/ycloud"
    );
  });

  it("devuelve null si no hay dominio configurado", () => {
    expect(buildWebhookUrl(undefined)).toBeNull();
  });
});

// reproduces and protects: la etiqueta decía "Sin verificar" aunque WhatsApp
// estuviera recibiendo y enviando mensajes, lo que confundía al dueño.
describe("resolveConnectionStatus", () => {
  it("no dice 'sin verificar' cuando ya hay mensajes reales moviéndose", () => {
    const result = resolveConnectionStatus({
      lastVerifyOk: null,
      receivingMessages: true,
      lastOutboundOkAt: null,
    });
    expect(result.status).toBe("funcionando");
    expect(result.label).toBe("Funcionando");
  });

  it("también cuenta como funcionando si YCloud aceptó un envío", () => {
    expect(
      resolveConnectionStatus({
        lastVerifyOk: null,
        receivingMessages: false,
        lastOutboundOkAt: Date.now(),
      }).status
    ).toBe("funcionando");
  });

  it("una prueba manual exitosa manda sobre todo lo demás", () => {
    expect(
      resolveConnectionStatus({ lastVerifyOk: true, receivingMessages: false }).status
    ).toBe("verificada");
  });

  it("una prueba fallida se muestra aunque haya tráfico", () => {
    expect(
      resolveConnectionStatus({ lastVerifyOk: false, receivingMessages: true }).status
    ).toBe("revisar");
  });

  it("solo dice 'sin verificar' cuando no hay ninguna evidencia", () => {
    const result = resolveConnectionStatus({
      lastVerifyOk: null,
      receivingMessages: false,
      lastOutboundOkAt: null,
    });
    expect(result.status).toBe("sin_verificar");
    expect(result.detail).toContain("Probar conexión");
  });
});
