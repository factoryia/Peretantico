import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type RequestStatusVariant =
  | "nuevo"
  | "en-proceso"
  | "completado"
  | "cancelado"
  | "sin-estado";

const variantStyles: Record<RequestStatusVariant, string> = {
  nuevo: "rounded-full border-green-200 bg-green-100 text-green-800",
  "en-proceso": "rounded-full border-yellow-200 bg-yellow-100 text-yellow-800",
  completado: "rounded-full border-slate-200 bg-slate-200 text-slate-800",
  cancelado: "rounded-full border-red-200 bg-red-100 text-red-800",
  "sin-estado": "rounded-full border-slate-200 bg-slate-100 text-slate-500",
};

export function mapRequestStatusToLabel(status?: string | null): string {
  switch (status) {
    case "Finalizada":
      return "Finalizada";
    case "Atendida":
      return "Atendida";
    case "EnProceso":
      return "En proceso";
    case "Incompleta":
      return "Incompleta";
    default:
      return status?.trim() || "Sin estado";
  }
}

export function getRequestStatusVariant(status?: string | null): RequestStatusVariant {
  const label = mapRequestStatusToLabel(status);
  const lowerStatus = label.toLowerCase();

  if (lowerStatus.includes("sin estado") || lowerStatus === "") return "sin-estado";
  if (
    lowerStatus.includes("rechaz") ||
    lowerStatus.includes("cancel") ||
    lowerStatus.includes("incompleta")
  ) {
    return "cancelado";
  }
  if (lowerStatus.includes("nuevo")) return "nuevo";
  if (
    lowerStatus.includes("proceso") ||
    lowerStatus.includes("asignado") ||
    lowerStatus.includes("camino")
  ) {
    return "en-proceso";
  }
  if (
    lowerStatus.includes("completado") ||
    lowerStatus.includes("entregado") ||
    lowerStatus.includes("atendida") ||
    lowerStatus.includes("finalizada")
  ) {
    return "completado";
  }
  return "sin-estado";
}

interface RequestStatusBadgeProps {
  status?: string | null;
  label?: string;
  className?: string;
}

export function RequestStatusBadge({
  status,
  label,
  className,
}: RequestStatusBadgeProps) {
  const resolvedLabel = label ?? mapRequestStatusToLabel(status);
  const variant = getRequestStatusVariant(status ?? resolvedLabel);

  return (
    <Badge
      variant="outline"
      className={cn("px-3 py-1 text-xs font-semibold", variantStyles[variant], className)}
    >
      {resolvedLabel}
    </Badge>
  );
}
