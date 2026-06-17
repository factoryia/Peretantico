import type { CompleteRequest } from "./complete-request";

export function getDistributorClientName(request: CompleteRequest): string {
  const info = request.infoService;
  if (info?.type === "node--water_sample_fridge" || info?.type === "node--medical_bills") {
    return (
      (info as { recipientFullName?: string; senderFullName?: string }).recipientFullName ||
      (info as { senderFullName?: string }).senderFullName ||
      request.applicant?.name ||
      "Sin nombre"
    );
  }
  return request.applicant?.name || "Sin nombre";
}

export function getDistributorAddress(request: CompleteRequest): string {
  const info = request.infoService;
  if (info?.type === "node--water_sample_fridge") {
    return (
      (info as { deliveryAddress?: string; recipientAddress?: string; senderAddress?: string })
        .deliveryAddress ||
      (info as { recipientAddress?: string }).recipientAddress ||
      (info as { senderAddress?: string }).senderAddress ||
      "Sin dirección"
    );
  }
  if (info?.type === "node--medical_bills") {
    return (
      (info as { recipientAddress?: string; senderAddress?: string }).recipientAddress ||
      (info as { senderAddress?: string }).senderAddress ||
      "Sin dirección"
    );
  }
  if (info?.type === "node--request_medication") {
    return (info as { address?: string }).address || request.applicant?.address || "Sin dirección";
  }
  return request.applicant?.address || "Sin dirección";
}

export function getDistributorServiceName(request: CompleteRequest): string {
  return request.subservice?.name || request.title || "Servicio";
}

export function formatDistributorRequestDate(dateString: string): {
  month: string;
  day: string;
  full: string;
} {
  try {
    const date = new Date(dateString);
    return {
      month: date.toLocaleDateString("es-CO", { month: "short" }).replace(".", "").toUpperCase(),
      day: String(date.getDate()),
      full: date.toLocaleDateString("es-CO", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    };
  } catch {
    return { month: "---", day: "--", full: "Fecha no disponible" };
  }
}

export function isDeliveryClosed(request: CompleteRequest): boolean {
  const status = request.requestStatus ?? "EnProceso";
  return status === "Atendida" || status === "Finalizada";
}
