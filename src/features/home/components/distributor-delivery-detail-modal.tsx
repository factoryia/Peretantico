import { useState } from "react";
import { MapPin, Package, User, FileText, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormDialogShell } from "@/components/common/form-dialog-shell";
import { DialogFooterActions } from "@/components/common/dialog-footer-actions";
import { DetailSectionCard } from "@/components/common/detail-section-card";
import { DeliveryStatusBadge } from "@/components/common/delivery-status-badge";
import { DistributorDeliveryForm } from "./distributor-delivery-form";
import { ImageModal } from "./image-modal";
import { DataPoint } from "./data-point";
import type { CompleteRequest } from "../utils/complete-request";
import {
  formatDistributorRequestDate,
  getDistributorAddress,
  getDistributorClientName,
  getDistributorServiceName,
  isDeliveryClosed,
} from "../utils/distributor-request-helpers";

interface DistributorDeliveryDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: CompleteRequest | null;
  onSuccess?: () => void;
}

export function DistributorDeliveryDetailModal({
  open,
  onOpenChange,
  request,
  onSuccess,
}: DistributorDeliveryDetailModalProps) {
  const [previewImage, setPreviewImage] = useState<{ url: string; caption: string } | null>(
    null
  );

  if (!request) return null;

  const closed = isDeliveryClosed(request);
  const date = formatDistributorRequestDate(request.created);
  const clientName = getDistributorClientName(request);
  const address = getDistributorAddress(request);
  const serviceName = getDistributorServiceName(request);

  return (
    <>
      <FormDialogShell
        open={open}
        onOpenChange={onOpenChange}
        title={`Solicitud ${request.field_application_number}`}
        description={`Creada el ${date.full} · ${serviceName}`}
        icon={ClipboardList}
        iconClassName="bg-orange-50 text-orange-600"
        size="lg"
        headerExtra={<DeliveryStatusBadge status={request.requestStatus} />}
        bodyClassName="bg-orange-50/20"
        footer={
          closed ? (
            <DialogFooterActions onCancel={() => onOpenChange(false)} cancelLabel="Cerrar" />
          ) : (
            <DialogFooterActions
              onCancel={() => onOpenChange(false)}
              cancelLabel="Cerrar"
              submitLabel="Guardar entrega"
              submitForm="distributor-delivery-form"
            />
          )
        }
      >
        <div className="space-y-5 p-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <DetailSectionCard title="Cliente" icon={User}>
              <DataPoint label="Nombre" value={clientName} />
              <DataPoint
                label="Teléfono"
                value={request.applicant?.phoneNumber || "No registrado"}
              />
            </DetailSectionCard>

            <DetailSectionCard title="Entrega" icon={MapPin}>
              <DataPoint label="Dirección" value={address} noBorder />
            </DetailSectionCard>
          </div>

          <DetailSectionCard title="Servicio" icon={Package}>
            <DataPoint label="Tipo de servicio" value={serviceName} />
            {request.title && request.title !== serviceName ? (
              <DataPoint label="Detalle" value={request.title} noBorder />
            ) : null}
          </DetailSectionCard>

          {request.field_observations ? (
            <DetailSectionCard title="Observaciones previas" icon={FileText}>
              <p className="text-sm leading-relaxed text-slate-700">
                {request.field_observations}
              </p>
            </DetailSectionCard>
          ) : null}

          {request.evidenceUrl ? (
            <DetailSectionCard title="Evidencia registrada" icon={FileText}>
              <div className="flex flex-col items-center gap-3">
                <img
                  src={request.evidenceUrl}
                  alt="Evidencia de entrega"
                  className="max-h-48 rounded-xl border object-contain"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => window.open(request.evidenceUrl, "_blank")}
                >
                  Ver en tamaño completo
                </Button>
              </div>
            </DetailSectionCard>
          ) : null}

          {!closed ? (
            <DetailSectionCard title="Formulario de entrega" icon={ClipboardList}>
              <DistributorDeliveryForm
                requestId={request.id}
                initialObservations={request.field_observations}
                onPreviewImage={(url, caption) => setPreviewImage({ url, caption })}
                onSuccess={() => {
                  onSuccess?.();
                  onOpenChange(false);
                }}
                hideSubmitButton
              />
            </DetailSectionCard>
          ) : (
            <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
              Esta entrega ya fue completada.
            </div>
          )}
        </div>
      </FormDialogShell>

      <ImageModal
        isOpen={!!previewImage}
        imageUrl={previewImage?.url ?? ""}
        caption={previewImage?.caption ?? ""}
        onClose={() => setPreviewImage(null)}
      />
    </>
  );
}
