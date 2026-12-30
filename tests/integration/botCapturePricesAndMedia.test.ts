import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_OPENAI_MODEL, getOpenAIModelName } from "../../convex/system/ai/openai";
import {
  buildInboundContextPrompt,
  buildServicesListReply,
  deriveInboundFlowDecision,
} from "../../convex/ycloudBot.helpers";
import { validateServiceField } from "../../convex/system/ai/tools/validateServiceField";
import { createRequest } from "../../convex/system/ai/tools/createRequest";
import { listServices } from "../../convex/system/ai/tools/listServices";

const originalOpenAIModel = process.env.OPENAI_MODEL;

afterEach(() => {
  process.env.OPENAI_MODEL = originalOpenAIModel;
  vi.restoreAllMocks();
});

async function invokeTool(
  toolObj: unknown,
  ctx: unknown,
  args: Record<string, unknown>
) {
  const tool = toolObj as {
    execute: (a: unknown, options: unknown) => Promise<unknown>;
  };
  return tool.execute.call(
    { ...(toolObj as object), ctx },
    args,
    { toolCallId: "test-bot-suite", messages: [] }
  );
}

describe("OpenAI model configuration", () => {
  it("defaults to gpt-4o-mini and respects OPENAI_MODEL override", () => {
    delete process.env.OPENAI_MODEL;
    expect(getOpenAIModelName()).toBe(DEFAULT_OPENAI_MODEL);
    expect(getOpenAIModelName()).toBe("gpt-4o-mini");

    process.env.OPENAI_MODEL = "gpt-4o";
    expect(getOpenAIModelName()).toBe("gpt-4o");
  });
});

describe("Services, prices and topic guard", () => {
  it("allows price questions like '¿Cuánto vale el servicio?' and 'precios'", () => {
    for (const query of ["¿Cuánto vale el servicio de medicamentos?", "precios", "tarifas", "¿Cuánto vale?"]) {
      const result = deriveInboundFlowDecision({
        rawText: query,
        hasMedia: false,
        lastOutboundContent: "Hola, ¿en qué puedo ayudarte?",
        services: [{ name: "Solicitud de Medicamentos", status: true, price: 40000, hasPriority: true, priorityPrice: 100000 }],
        hasSessionServiceId: false,
        sessionFieldIdsCount: 0,
        applicantNeedsProfile: false,
      });
      expect(result.shouldBlock, `Query "${query}" should not be blocked`).toBe(false);
    }
  });

  it("returns active services with normal, priority prices and estimated hours", async () => {
    const ctx = {
      runQuery: vi.fn().mockResolvedValue([
        {
          _id: "svc_1",
          name: "Solicitud de Medicamentos",
          status: true,
          price: 40000,
          hasPriority: true,
          priorityPrice: 100000,
          estimatedHours: 24,
          priorityHours: 8,
        },
        {
          _id: "svc_2",
          name: "Servicio Inactivo",
          status: false,
          price: 10000,
        },
      ]),
    };

    const res = (await invokeTool(listServices, ctx, {})) as {
      services: Array<{ name: string; price?: number; priorityPrice?: number; estimatedHours?: number; priorityHours?: number }>;
    };

    expect(res.services).toHaveLength(1);
    expect(res.services[0]).toMatchObject({
      name: "Solicitud de Medicamentos",
      price: 40000,
      priorityPrice: 100000,
      estimatedHours: 24,
      priorityHours: 8,
    });

    const formatted = buildServicesListReply(res.services);
    expect(formatted).toContain("Solicitud de Medicamentos - normal $40.000 | prioritario $100.000");
  });
});

describe("PDF, images and multi-file capture", () => {
  it("accepts pre-downloaded PDF and image mediaStorageIds on multi-file fields", async () => {
    const ctx = {
      runQuery: vi.fn().mockResolvedValue({
        fields: [
          {
            _id: "field_docs",
            name: "Orden médica y cédula",
            type: "File",
            required: true,
            multiple: true,
            settings: { maxFiles: 3 },
          },
        ],
      }),
      storage: {
        store: vi.fn(),
        getUrl: vi
          .fn()
          .mockResolvedValueOnce("https://convex.storage/orden.pdf")
          .mockResolvedValueOnce("https://convex.storage/cedula.jpg"),
      },
    };

    const res = (await invokeTool(validateServiceField, ctx, {
      serviceId: "svc_med",
      fieldId: "field_docs",
      value: "Orden médica y cédula",
      mediaStorageIds: ["kg2_pdf_1", "kg2_img_2"],
      fileNames: ["orden_medica.pdf", "cedula_frente.jpg"],
    })) as {
      ok: boolean;
      normalizedValue?: string[];
      files?: Array<{ storageId: string; url: string; fileName: string }>;
    };

    expect(res.ok).toBe(true);
    expect(res.normalizedValue).toEqual(["kg2_pdf_1", "kg2_img_2"]);
    expect(res.files).toEqual([
      { storageId: "kg2_pdf_1", url: "https://convex.storage/orden.pdf", fileName: "orden_medica.pdf", contentType: undefined },
      { storageId: "kg2_img_2", url: "https://convex.storage/cedula.jpg", fileName: "cedula_frente.jpg", contentType: undefined },
    ]);
  });

  it("includes mediaFilename and mediaFilenames in the agent context prompt", () => {
    const prompt = buildInboundContextPrompt({
      contactId: "whatsapp:+573001234567",
      effectiveText: "Aquí envío los documentos",
      mediaType: "document",
      mediaFilename: "orden_medica.pdf",
      mediaFilenames: ["orden_medica.pdf", "cedula.jpg"],
      mediaStorageId: "kg2_pdf_1",
      mediaStorageIds: ["kg2_pdf_1", "kg2_img_2"],
    });

    expect(prompt).toContain("mediaFilename=orden_medica.pdf");
    expect(prompt).toContain("mediaFilenames=[orden_medica.pdf,cedula.jpg]");
    expect(prompt).toContain("mediaStorageIds=[kg2_pdf_1,kg2_img_2]");
  });

  it("accepts Spanish 'transferencia' with storageId receipt and resolves storage URL", async () => {
    let createdPayload: Record<string, unknown> | null = null;
    const ctx = {
      runQuery: vi.fn().mockImplementation((_: unknown, q: { id?: string; contactId?: string }) => {
        if (q?.id === "svc_det") {
          return Promise.resolve({
            workflowMode: "deterministic",
            workflowConfig: { requirePaymentMethod: true },
            price: 40000,
            hasPriority: true,
            priorityPrice: 100000,
            fields: [
              { _id: "field_eps", name: "EPS", type: "Text", required: true, status: true },
              { _id: "field_pdf", name: "Orden médica", type: "File", required: true, status: true },
            ],
          });
        }
        if (q?.id === "profile_1") return Promise.resolve({ _id: "profile_1", address: "Calle 10 # 5-20" });
        // Historial del chat: el cliente dio su EPS y eligió transferencia.
        if ("limit" in q) return Promise.resolve([{ direction: "INBOUND", content: "Nueva EPS, pago por transferencia" }]);
        if (q?.contactId) return Promise.resolve({ _id: "sess_1", data: { flow: {} } });
        if (q?.id === "req_1") return Promise.resolve({ applicationNumber: "0001" });
        return Promise.resolve(null);
      }),
      runMutation: vi.fn().mockImplementation((_: unknown, m: Record<string, unknown>) => {
        if (m?.serviceId && m?.applicantId) {
          createdPayload = m;
          return Promise.resolve({ requestId: "req_1", applicationNumber: "0001" });
        }
        return Promise.resolve({});
      }),
      storage: {
        store: vi.fn(),
        getUrl: vi.fn().mockImplementation((id: string) => Promise.resolve(`https://convex.storage/${id}`)),
      },
    };

    const res = (await invokeTool(createRequest, ctx, {
      contactId: "whatsapp:+573001234567",
      applicantId: "profile_1",
      serviceId: "svc_det",
      isPrioritized: false,
      paymentMethod: "transferencia",
      address: "Calle 10 # 5-20, La Mesa",
      data: [
        { fieldId: "field_eps", value: "Nueva EPS" },
        { fieldId: "field_pdf", value: "kg2_orden_pdf" },
      ],
      attachments: [{ fileName: "comprobante.jpg", url: "", storageId: "kg2_receipt_img" }],
    })) as { ok: boolean; applicationNumber?: string };

    expect(res.ok).toBe(true);
    expect(res.applicationNumber).toBe("0001");
    expect(createdPayload).toMatchObject({
      serviceValue: 40000,
      paymentMethod: "transferencia",
      paymentStatus: "pending_admin_validation",
      adminValidationStatus: "pending",
    });
    const attachments = (createdPayload?.attachments ?? []) as Array<{ kind?: string; url?: string; storageId?: string }>;
    expect(attachments).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "service_field", storageId: "kg2_orden_pdf", url: "https://convex.storage/kg2_orden_pdf" }),
        expect.objectContaining({ kind: "payment_receipt", storageId: "kg2_receipt_img", url: "https://convex.storage/kg2_receipt_img" }),
      ])
    );
  });

  it("normalizes DD/MM/AAAA dates in validateServiceField", async () => {
    const ctx = {
      runQuery: vi.fn().mockResolvedValue({
        fields: [{ _id: "field_date", name: "Fecha de nacimiento", type: "Date", required: true }],
      }),
    };

    const res = await invokeTool(validateServiceField, ctx, {
      serviceId: "svc_1",
      fieldId: "field_date",
      value: "26/11/1960",
    });

    expect(res).toEqual({ ok: true, normalizedValue: "1960-11-26" });
  });
});
