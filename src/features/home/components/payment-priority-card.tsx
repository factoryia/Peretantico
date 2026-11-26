import { DollarSign } from "lucide-react";
import { DataPoint } from "./data-point";
import { cn } from "@/lib/utils";
import { DetailSectionCard } from "@/components/common/detail-section-card";

interface PaymentPriorityCardProps {
  priority: "normal" | "prioritario" | "urgente";
  paymentMethod: string;
}

export function PaymentPriorityCard({
  priority,
  paymentMethod,
}: PaymentPriorityCardProps) {
  const priorityStyles = {
    normal: "border border-slate-200 bg-slate-100 text-slate-700",
    prioritario: "border border-amber-200 bg-amber-50 text-amber-700 font-semibold",
    urgente: "border border-rose-200 bg-rose-50 text-rose-700 font-semibold",
  };

  const priorityLabels = {
    normal: "Normal",
    prioritario: "Prioritario",
    urgente: "Urgente",
  };

  return (
    <DetailSectionCard title="Pago y prioridad" icon={DollarSign}>
        <div className="flex justify-between gap-5">
          <div className="flex-1">
            <DataPoint
              noBorder
              label="Tipo de Servicio"
              value={
                <span
                  className={cn(
                    "inline-block px-2 py-0.5 rounded-xl text-sm",
                    priorityStyles[priority]
                  )}
                >
                  {priorityLabels[priority]}
                </span>
              }
            />
          </div>
          <div className="flex-1">
            <DataPoint noBorder label="Método de Pago" value={paymentMethod} />
          </div>
        </div>
    </DetailSectionCard>
  );
}
