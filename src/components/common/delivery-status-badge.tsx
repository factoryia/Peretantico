import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { mapRequestStatusToLabel } from "./request-status-badge";

const deliveryStatusStyles: Record<string, string> = {
  "En proceso": "rounded-full border-sky-200 bg-sky-50 text-sky-700",
  EnProceso: "rounded-full border-sky-200 bg-sky-50 text-sky-700",
  Completada: "rounded-full border-emerald-200 bg-emerald-50 text-emerald-700",
  Atendida: "rounded-full border-emerald-200 bg-emerald-50 text-emerald-700",
  Finalizada: "rounded-full border-emerald-200 bg-emerald-50 text-emerald-700",
  Incompleta: "rounded-full border-amber-200 bg-amber-50 text-amber-700",
  "Completada parcialmente":
    "rounded-full border-amber-200 bg-amber-50 text-amber-700",
  "Parcialmente completada":
    "rounded-full border-amber-200 bg-amber-50 text-amber-700",
  "No completada": "rounded-full border-rose-200 bg-rose-50 text-rose-700",
  "Sin estado": "rounded-full border-slate-200 bg-slate-100 text-slate-600",
};

function getDeliveryStatusLabel(status?: string | null): string {
  const label = mapRequestStatusToLabel(status);
  if (label === "Incompleta") return "Completada parcialmente";
  if (label === "Atendida" || label === "Finalizada") return "Completada";
  if (label === "En proceso") return "En proceso";
  return label;
}

interface DeliveryStatusBadgeProps {
  status?: string | null;
  className?: string;
}

export function DeliveryStatusBadge({ status, className }: DeliveryStatusBadgeProps) {
  const label = getDeliveryStatusLabel(status);
  const style =
    deliveryStatusStyles[label] ||
    deliveryStatusStyles[status ?? ""] ||
    deliveryStatusStyles["Sin estado"];

  return (
    <Badge variant="outline" className={cn("px-2.5 py-0.5 text-xs font-medium", style, className)}>
      {label}
    </Badge>
  );
}
