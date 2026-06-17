import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { mapRequestStatusToLabel } from "./request-status-badge";

const deliveryStatusStyles: Record<string, string> = {
  "En proceso": "rounded-full border-orange-200 bg-orange-100 text-orange-800",
  EnProceso: "rounded-full border-orange-200 bg-orange-100 text-orange-800",
  Completada: "rounded-full border-green-200 bg-green-100 text-green-800",
  Atendida: "rounded-full border-green-200 bg-green-100 text-green-800",
  Finalizada: "rounded-full border-green-200 bg-green-100 text-green-800",
  Incompleta: "rounded-full border-yellow-200 bg-yellow-100 text-yellow-800",
  "Completada parcialmente": "rounded-full border-yellow-200 bg-yellow-100 text-yellow-800",
  "Parcialmente completada": "rounded-full border-yellow-200 bg-yellow-100 text-yellow-800",
  "No completada": "rounded-full border-red-200 bg-red-100 text-red-800",
  "Sin estado": "rounded-full border-slate-200 bg-slate-100 text-slate-500",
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
    <Badge variant="outline" className={cn("px-3 py-1 text-xs font-semibold", style, className)}>
      {label}
    </Badge>
  );
}
