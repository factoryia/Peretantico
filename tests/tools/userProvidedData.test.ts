import { describe, expect, it, vi } from "vitest";
import { getFunctionName } from "convex/server";
import { validateServiceField } from "../../convex/system/ai/tools/validateServiceField";
import { createApplicantProfile } from "../../convex/system/ai/tools/createApplicantProfile";
import { createRequest } from "../../convex/system/ai/tools/createRequest";
import { userProvidedText } from "../../convex/system/ai/userProvidedData";

type Message = { direction: "INBOUND" | "OUTBOUND"; content: string };
type ToolOutput = Record<string, unknown> & { ok: boolean; message?: string };

const CONTACT_ID = "whatsapp:+573000000000";
const SERVICE_ID = "service_1";
const FIELD_ID = "field_1";

const inbound = (content: string): Message => ({ direction: "INBOUND", content });
const outbound = (content: string): Message => ({ direction: "OUTBOUND", content });

async function invoke(tool: unknown, ctx: unknown, args: unknown): Promise<ToolOutput> {
  const executable = tool as { execute: (args: unknown, options: unknown) => Promise<unknown> };
  return (await executable.execute.call({ ...(tool as object), ctx }, args, {
    toolCallId: "test-call",
    messages: [],
  })) as ToolOutput;
}

function buildCtx(options: { messages?: Message[]; profileId?: string; fieldType?: string } = {}) {
  const mutations: string[] = [];
  let profileId = options.profileId;
  return {
    mutations,
    runQuery: vi.fn(async (ref: never, args: { id?: string }) => {
      switch (getFunctionName(ref)) {
        case "ycloudState:listRecentMessages":
          return options.messages ?? [];
        case "whatsappBotState:getApplicantByContact":
          return { _id: "applicant_1", profileId };
        case "whatsappBotState:getSessionByContact":
          return { _id: "session_1", profileId, data: {} };
        case "profiles:get":
          return { _id: args.id, address: "Calle 10 # 5-20" };
        case "services:get":
          if (args.id !== SERVICE_ID) throw new Error("ArgumentValidationError");
          return {
            price: 40000,
            workflowMode: "deterministic",
            workflowConfig: { requirePaymentMethod: true, branches: [] },
            fields: [{ _id: FIELD_ID, name: "Cantidad", type: options.fieldType ?? "Number", required: true, status: true }],
          };
        case "requests:get":
          return { applicationNumber: "0001" };
        default:
          return null;
      }
    }),
    runMutation: vi.fn(async (ref: never) => {
      const name = getFunctionName(ref);
      mutations.push(name);
      if (name === "whatsappBotState:patchApplicant") profileId = profileId ?? "profile_1";
      if (name === "requests:create") return { requestId: "request_1", applicationNumber: "0001" };
      return null;
    }),
    storage: { getUrl: async () => null },
  };
}

describe("reproduces and protects: el bot rechazaba teléfonos válidos antes de elegir servicio", () => {
  it.each([
    ["logistica", "telefono", "3001112233"],
    ["logistica", "phone", "300 111 2233"],
    ["", "phoneNumber", "+57 300 111 2233"],
    ["", "", "3001112233"],
  ])("acepta el teléfono con serviceId=%j fieldId=%j", async (serviceId, fieldId, value) => {
    const result = await invoke(validateServiceField, buildCtx(), { serviceId, fieldId, value });
    expect(result).toEqual({ ok: true, normalizedValue: "3001112233" });
  });

  it("acepta el nombre del cliente", async () => {
    const result = await invoke(validateServiceField, buildCtx(), {
      serviceId: "logistica",
      fieldId: "nombre_completo",
      value: "Marta Prueba Gómez",
    });
    expect(result).toEqual({ ok: true, normalizedValue: "Marta Prueba Gómez" });
  });

  it.each(["123", "30011122334"])("sigue rechazando un teléfono inválido (%s)", async (value) => {
    const result = await invoke(validateServiceField, buildCtx(), {
      serviceId: "",
      fieldId: "telefono",
      value,
    });
    expect(result.ok).toBe(false);
    expect(result.message).toContain("10 dígitos");
  });

  it("distingue un ID equivocado de un dato inválido del cliente", async () => {
    const result = await invoke(validateServiceField, buildCtx(), {
      serviceId: "medicamentos",
      fieldId: "eps",
      value: "Sanitas",
    });
    expect(result.ok).toBe(false);
    expect(result.invalidReference).toBe(true);
  });
});

describe("reproduces and protects: el bot inventaba el número de documento", () => {
  const profileArgs = {
    contactId: CONTACT_ID,
    phoneNumber: "3001112233",
    fullName: "Marta Prueba Gómez",
    documentType: "Cédula",
  };

  it.each([
    ["nunca lo escribió", [inbound("Sí, todo está correcto.")]],
    ["solo lo escribió el bot", [outbound("¿Tu cédula es 123456789?")]],
    ["es parte de otro número", [inbound("Mi cédula es 1234567890")]],
    ["lo escribió como otro dato", [outbound("¿Cuántos sobres?"), inbound("123456789")]],
  ])("no crea el perfil si el cliente %s", async (_, messages) => {
    const ctx = buildCtx({ messages });
    const result = await invoke(createApplicantProfile, ctx, { ...profileArgs, documentNumber: "123456789" });
    expect(result.ok).toBe(false);
    expect(result.missingDocument).toBe(true);
    expect(ctx.mutations).toEqual([]);
  });

  it.each(["1000200300", "CC 1.000.200.300", "1️⃣ Cédula\n2️⃣ 1000200300", "1 1000200300", "cc1000200300"])(
    "crea el perfil cuando el cliente escribe %j",
    async (text) => {
      const ctx = buildCtx({ messages: [outbound("Indícame tu tipo y número de documento."), inbound(text)] });
      const result = await invoke(createApplicantProfile, ctx, { ...profileArgs, documentNumber: "1000200300" });
      expect(result.ok).toBe(true);
    }
  );

  it("no usa el celular del cliente como cédula", async () => {
    const ctx = buildCtx({ messages: [outbound("Dime tu nombre, cédula y teléfono"), inbound("Marta, 3001112233")] });
    const result = await invoke(createApplicantProfile, ctx, { ...profileArgs, documentNumber: "3001112233" });
    expect(result.missingDocument).toBe(true);
  });

  it("createRequest tampoco crea un perfil con un documento inventado", async () => {
    const ctx = buildCtx({ messages: [inbound("efectivo")] });
    const result = await invoke(createRequest, ctx, {
      contactId: CONTACT_ID,
      phoneNumber: "3001112233",
      applicant: { fullName: "Marta", documentType: "Cédula", documentNumber: "123456789" },
      serviceId: SERVICE_ID,
      data: [{ fieldId: FIELD_ID, value: 5 }],
      paymentMethod: "efectivo",
    });
    expect(result.missingApplicant).toBe(true);
    expect(ctx.mutations).not.toContain("profiles:createCustomer");
  });
});

describe("reproduces and protects: el bot inventaba el método de pago", () => {
  const PAYMENT_QUESTION = "¿Cómo desea realizar el pago: efectivo, transferencia o contraentrega?";
  const DONE = "✅ Hemos recibido la información y los documentos de tu solicitud.\n\nNúmero de radicado: *0001*.";

  const run = (messages: Message[], paymentMethod = "efectivo") => {
    const ctx = buildCtx({ messages, profileId: "profile_1" });
    return invoke(createRequest, ctx, {
      contactId: CONTACT_ID,
      serviceId: SERVICE_ID,
      data: [{ fieldId: FIELD_ID, value: 5 }],
      paymentMethod,
      address: "Calle 10 # 5-20",
    }).then((result) => ({ result, ctx }));
  };

  it.each<[string, Message[], string]>([
    ["nunca se habló de pago", [outbound("¿Todo está correcto?"), inbound("Sí, todo está correcto.")], "efectivo"],
    ["el cliente eligió otro", [outbound(PAYMENT_QUESTION), inbound("contraentrega")], "efectivo"],
    ["confirmó sin elegir entre varias opciones", [outbound(PAYMENT_QUESTION), inbound("sí")], "efectivo"],
    ["lo eligió para una solicitud anterior", [inbound("efectivo"), outbound(DONE), inbound("otro servicio")], "efectivo"],
  ])("no crea la solicitud si %s", async (_, messages, method) => {
    const { result, ctx } = await run(messages, method);
    expect(result.ok).toBe(false);
    expect(result.missingPaymentMethod).toBe(true);
    expect(ctx.mutations).not.toContain("requests:create");
  });

  it.each<[string, Message[], string]>([
    ["lo escribe", [outbound(PAYMENT_QUESTION), inbound("Pagaré en efectivo.")], "efectivo"],
    ["escribe contra entrega separado", [outbound(PAYMENT_QUESTION), inbound("contra entrega")], "contraentrega"],
    ["elige por número", [outbound("Pago:\n1️⃣ Efectivo\n2️⃣ Transferencia\n3️⃣ Contraentrega"), inbound("3")], "contraentrega"],
    ["confirma un resumen que lo muestra", [outbound("Método de pago: efectivo. ¿Todo correcto?"), inbound("Sí, correcto")], "efectivo"],
  ])("crea la solicitud cuando el cliente %s", async (_, messages, method) => {
    const { result } = await run(messages, method);
    expect(result.ok).toBe(true);
  });
});

describe("reproduces and protects: el bot rellenaba campos que el cliente no había dado", () => {
  const chat = [
    inbound("Mi nombre es Marta Prueba Gómez, tel 300 111 2233"),
    inbound("cra 20 #15-30 la mesa"),
  ];

  it.each(["nombre enviado", "direccion enviada", "0000000000", "input del usuario", "Calle 99 # 88-77, Bogotá"])(
    "rechaza %j",
    (value) => expect(userProvidedText(value, chat)).toBe(false)
  );

  it.each([
    "Marta Prueba Gómez",
    "3001112233",
    "Carrera 20 # 15-30, La Mesa",
    "La Mesa, Cundinamarca",
    "Marta, 3001112233",
    "No aplica",
    "input del usuario: Marta",
  ])("acepta %j", (value) => expect(userProvidedText(value, chat)).toBe(true));

  it("acepta los datos registrados de un cliente conocido", () => {
    expect(userProvidedText("Calle 10 # 5-20, Yopal", [inbound("sí")], ["Calle 10 # 5-20, Yopal"])).toBe(true);
  });

  it.each([[inbound("Normal"), false], [inbound("Ana Gómez"), true]] as const)(
    "createRequest verifica los campos de texto (%j)",
    async (message, ok) => {
      const ctx = buildCtx({ messages: [message, inbound("efectivo")], profileId: "profile_1", fieldType: "Text" });
      const result = await invoke(createRequest, ctx, {
        contactId: CONTACT_ID,
        serviceId: SERVICE_ID,
        data: [{ fieldId: FIELD_ID, value: "Ana Gómez" }],
        paymentMethod: "efectivo",
        address: "Calle 10 # 5-20",
      });
      expect(result.ok).toBe(ok);
    }
  );
});
