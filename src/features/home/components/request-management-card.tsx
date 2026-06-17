import { ClipboardCheck, Save, Loader2 } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DetailSectionCard } from "@/components/common/detail-section-card";

export interface Distributor {
  id: string;
  name: string;
}

interface RequestManagementCardProps {
  serviceValue?: number;
  logisticsCost?: number;
  assignedDistributor?: string;
  distributors: Distributor[];
  onSave: (data: {
    serviceValue: number;
    logisticsCost: number;
    distributorId: string;
  }) => Promise<void>;
  formId?: string;
  hideSubmitButton?: boolean;
}

export function RequestManagementCard({
  serviceValue = 0,
  logisticsCost = 0,
  assignedDistributor = "",
  distributors,
  onSave,
  formId = "request-management-form",
  hideSubmitButton = false,
}: RequestManagementCardProps) {
  const [formData, setFormData] = useState({
    serviceValue: serviceValue || "",
    logisticsCost: logisticsCost || "",
    distributorId: assignedDistributor || "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSave({
        serviceValue: Number(formData.serviceValue),
        logisticsCost: Number(formData.logisticsCost),
        distributorId: formData.distributorId,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DetailSectionCard title="Gestión / Asignación" icon={ClipboardCheck} variant="muted">
      <form id={formId} onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="valorServicio"
            className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Valor total del servicio ($)
          </label>
          <Input
            type="number"
            id="valorServicio"
            disabled={isSubmitting}
            placeholder="Ej: 15000"
            value={formData.serviceValue}
            onChange={(e) =>
              setFormData({ ...formData, serviceValue: e.target.value })
            }
            className="h-11 rounded-xl bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="asignarRepartidor"
            className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Asignar repartidor
          </label>
          <Select
            value={formData.distributorId}
            onValueChange={(value) =>
              setFormData({ ...formData, distributorId: value })
            }
            disabled={isSubmitting}
          >
            <SelectTrigger id="asignarRepartidor" className="h-11 rounded-xl bg-white">
              <SelectValue placeholder="Seleccionar repartidor..." />
            </SelectTrigger>
            <SelectContent>
              {distributors.map((distributor) => (
                <SelectItem key={distributor.id} value={distributor.id}>
                  {distributor.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {!hideSubmitButton ? (
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-11 w-full rounded-xl bg-blue-600 font-bold uppercase tracking-wide hover:bg-blue-700"
          >
            {isSubmitting ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <Save className="mr-2 size-4" />
            )}
            {isSubmitting ? "Guardando..." : "Guardar y actualizar solicitud"}
          </Button>
        ) : null}
      </form>
    </DetailSectionCard>
  );
}
