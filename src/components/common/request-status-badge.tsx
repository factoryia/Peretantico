import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type RequestStatusVariant =
  | "nuevo"
  | "en-proceso"
  | "completado"
  | "cancelado"
  | "sin-estado";

const variantStyles: Record<RequestStatusVariant, string> = {
  nuevo: "rounded-full border-emerald-200 bg-emerald-50 text-emerald-700",
  "en-proceso": "rounded-full border-sky-200 bg-sky-50 text-sky-700",
  completado: "rounded-full border-emerald-200 bg-emerald-50 text-emerald-700",
  cancelado: "rounded-full border-rose-200 bg-rose-50 text-rose-700",
  "sin-estado": "rounded-full border-slate-200 bg-slate-100 text-slate-600",
};

const dotStyles: Record<RequestStatusVariant, string> = {
  nuevo: "bg-emerald-500",
  "en-proceso": "bg-sky-500",
  completado: "bg-emerald-500",
  cancelado: "bg-rose-500",
  "sin-estado": "bg-slate-400",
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
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium",
        variantStyles[variant],
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dotStyles[variant])} />
      {resolvedLabel}
    </Badge>
  );
}
