import { CheckCircle2, Image, XCircle, FileDown, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getRequestSubtitle, getRequestTitle } from "./request-header";
import { PatientDataCard } from "./patient-data-card";
import { RequestDetailCard } from "./request-detail-card";
import { PaymentPriorityCard } from "./payment-priority-card";
import {
  RequestManagementCard,
  type Distributor,
} from "./request-management-card";
import { WaterSampleFridgeInfo } from "./water-sample-info";
import type {
  CompleteRequest,
  MedicalBillsInfoService,
  WaterSampleFridgeInfoService,
  PropertyCertificationInfoService,
  PropertyUnbundlingInfoService,
} from "../utils/complete-request";
import { toast } from "sonner";
import { useRequestDetail } from "../hooks/use-request-detail";
import { useMutation, useQuery } from "convex/react";
import { api as convexApi } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { AttachmentsCard } from "./attachments-card";
import { downloadRequestPdfFromCompleteRequest } from "../utils/request-pdf";
import { DistributorDeliveryForm } from "./distributor-delivery-form";
import { ImageModal } from "./image-modal";
import { useState } from "react";
import { useDistributorId } from "../hooks/use-distributor-id";
import { FormDialogShell } from "@/components/common/form-dialog-shell";
import { DialogFooterActions } from "@/components/common/dialog-footer-actions";
import { DetailSectionCard } from "@/components/common/detail-section-card";
import {
  mapRequestStatusToLabel,
  RequestStatusBadge,
} from "@/components/common/request-status-badge";

interface RequestDetailViewModalProps {
  isOpen: boolean;
  request: CompleteRequest | null;
  onOpenChange: (open: boolean) => void;
  onAssignDistributor: (distributorId: string) => Promise<void>;
  onUpdateRequest?: (requestId: string, data: any) => Promise<void>;
  isDistributor?: boolean;
}

export function RequestDetailViewModal({
  isOpen,
  onOpenChange,
  request: initialRequest,
  // onAssignDistributor,
  // onUpdateRequest,
  isDistributor = false,
}: RequestDetailViewModalProps) {
  const [previewImage, setPreviewImage] = useState<{ url: string; caption: string } | null>(null);
  const { data: myDistributorId } = useDistributorId();

  // Fetch complete request details when modal is open and we have an ID
  const { data: detailedRequest, isLoading: isDetailLoading } = useRequestDetail(
    isOpen && initialRequest?.id ? initialRequest.id : null
  );

  const updateRequestMutation = useMutation(convexApi.requests.update);
  const assignDistributorMutation = useMutation(convexApi.requests.assignDistributor);
  const setAdminValidationMutation = useMutation(convexApi.requests.setAdminValidation);
  
  // Fetch distributors directly from Convex
  const distributorsData = useQuery(convexApi.distributors.listAll, {});

  // Use detailed request if available, otherwise fallback to initial
  const request = detailedRequest || initialRequest;
  const isDeliveryClosed =
    request?.requestStatus === "Atendida" || request?.requestStatus === "Finalizada";
  const isAssignedDistributor =
    Boolean(myDistributorId) && request?.distributor?.id === String(myDistributorId);
  const canRegisterDelivery =
    Boolean(request) && !isDeliveryClosed && (isDistributor || isAssignedDistributor);

  // Transform data to match our interface with safety checks
  const distributorsList: Distributor[] = Array.isArray(distributorsData)
    ? (distributorsData as any[]).map((item: any) => ({
        id: item._id as string,
        name: (item.title as string) || (item.name as string) || "Sin nombre",
      }))
    : [];

  // Add current distributor if not in list
  if (
    request?.distributor?.id &&
    !distributorsList.find((d) => d.id === request.distributor?.id)
  ) {
    distributorsList.push({
      id: request.distributor.id,
      name:
        (request.distributor as any).title ||
        (request.distributor as any).name ||
        "Repartidor Actual",
    });
  }

  // Datos de ejemplo para adjuntos (placeholder)

  const handleSave = async (data: {
    serviceValue: number;
    logisticsCost: number;
    distributorId: string;
  }) => {
    if (!request) return;

    try {
      if (data.distributorId) {
        // Use Convex mutation for assignment if possible, or fallback to prop if logic is complex
        // The prop onAssignDistributor might handle legacy logic or refetching
        // Let's try to use the Convex mutation directly for consistency
        await assignDistributorMutation({ 
            id: request.id as Id<"requests">, 
            distributorId: data.distributorId as Id<"distributors"> 
        });
        
        // Also call the prop to notify parent if needed (e.g. for table refresh)
        // But onAssignDistributor expects a promise void.
        // If we use convex mutation, we might not need to call onAssignDistributor if we invalidate queries via Convex
        // But let's keep calling it for now to maintain behavior
        // actually, let's skip onAssignDistributor prop if we are fully convex
      }

      await updateRequestMutation({
        id: request.id as Id<"requests">,
        serviceValue: data.serviceValue,
        logisticsCosts: data.logisticsCost,
        // We might want to update prioritizedValue too if it's mapped to serviceValue in UI
        prioritizedValue: data.serviceValue, 
      });

      toast.success("Solicitud actualizada correctamente.");
      onOpenChange(false);
    } catch (error) {
      console.error("Error al actualizar la solicitud desde el detalle:", error);
      toast.error("Error al actualizar la solicitud");
    }
  };

  if (!request) return null;

  // Formatear fecha de creación
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("es-CO", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Fecha no disponible";
    }
  };

  // Determinar variante del estado — handled by RequestStatusBadge

  const normalizePaymentMethod = (value?: string | null) => {
    const normalized = String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase();

    if (!normalized) return "";
    if (normalized === "transferencia") return "transfer";
    if (normalized === "efectivo") return "cash";
    if (normalized === "tarjeta") return "card";
    if (normalized === "contraentrega") return "contraentrega";
    if (normalized === "delivery") return "contraentrega";
    return normalized;
  };

  const statusLabel = mapRequestStatusToLabel(request.requestStatus);
  const adminValidationStatusLabel =
    request.adminValidationStatus === "approved"
      ? "Aprobado"
      : request.adminValidationStatus === "rejected"
        ? "Rechazado"
        : request.adminValidationStatus === "pending"
          ? "Pendiente"
          : "No requerida";
  const paymentMethodKey = normalizePaymentMethod(request.paymentMethod);
  const paymentMethodLabel =
    paymentMethodKey === "transfer"
      ? "Transferencia"
      : paymentMethodKey === "cash"
        ? "Efectivo"
        : paymentMethodKey === "card"
          ? "Tarjeta"
          : paymentMethodKey === "contraentrega"
            ? "Contraentrega"
            : paymentMethodKey
              ? request.paymentMethod ?? paymentMethodKey
              : "Sin método de pago";

  const handleAdminValidation = async (status: "approved" | "rejected") => {
    if (!request?.id) return;

    const reason =
      status === "rejected"
        ? window.prompt("Motivo del rechazo del comprobante", request.adminValidationReason ?? "")?.trim()
        : undefined;

    if (status === "rejected" && !reason) {
      toast.error("Para rechazar el comprobante debes indicar un motivo.");
      return;
    }

    try {
      await setAdminValidationMutation({
        id: request.id as Id<"requests">,
        status,
        reason,
      });
      toast.success(status === "approved" ? "Comprobante aprobado" : "Comprobante rechazado");
    } catch (error) {
      console.error("Error validando comprobante:", error);
      toast.error("No se pudo actualizar la validación administrativa");
    }
  };

  const getEps = (): string => {
    const info = request.infoService as any;
    if (info?.type === "node--request_medication") {
      return info.eps || "N/A";
    }
    return "N/A";
  };

  const getDrugstore = (): string => {
    const info = request.infoService as any;
    if (info?.type === "node--request_medication") {
      return info.drugstore || "N/A";
    }
    return "N/A";
  };

  // Se elimina el manejo de adjuntos para este flujo

  const getFullName = () => {
    if (request.infoService?.type === "node--water_sample_fridge") {
      return (
        (request.infoService as WaterSampleFridgeInfoService).senderFullName ||
        "Sin nombre"
      );
    } else if (request.infoService?.type === "node--medical_bills") {
      return (
        (request.infoService as MedicalBillsInfoService).senderFullName ||
        "Sin nombre"
      );
    } else if (request.infoService?.type === "node--property_certification") {
      return (
        (request.infoService as PropertyCertificationInfoService).ownerName ||
        "Sin nombre"
      );
    } else if (
      request.infoService?.type === "node--property_unbundling_request"
    ) {
      return (
        (request.infoService as PropertyUnbundlingInfoService).fullName ||
        "Sin nombre"
      );
    }
    return request.applicant?.name || "Sin nombre";
  };

  const getPhoneNumber = () => {
    if (request.infoService?.type === "node--water_sample_fridge") {
      return (
        (request.infoService as WaterSampleFridgeInfoService)
          .senderContactPhone || "Sin teléfono"
      );
    } else if (request.infoService?.type === "node--medical_bills") {
      return (
        (request.infoService as MedicalBillsInfoService).senderContactPhone ||
        "Sin teléfono"
      );
    } else if (
      request.infoService?.type === "node--property_unbundling_request"
    ) {
      return (
        (request.infoService as PropertyUnbundlingInfoService).phoneNumber ||
        "Sin teléfono"
      );
    }
    return request.applicant?.phoneNumber || "Sin teléfono";
  };

  const getAddress = () => {
    if (request.infoService?.type === "node--water_sample_fridge") {
      return (
        (request.infoService as WaterSampleFridgeInfoService).senderAddress ||
        "Sin dirección"
      );
    } else if (request.infoService?.type === "node--medical_bills") {
      return (
        (request.infoService as MedicalBillsInfoService).senderAddress ||
        "Sin dirección"
      );
    }
    return request.applicant?.address || "Sin dirección";
  };

  const serviceType = request.infoService?.type || "Sin tipo";
  const requestTitle = getRequestTitle(serviceType, request.field_application_number || "Sin número");
  const requestSubtitle = getRequestSubtitle(
    serviceType,
    request.field_application_number || "Sin número",
    formatDate(request.created)
  );
  const showAdminValidationActions =
    !isDistributor &&
    request.adminValidationStatus === "pending" &&
    paymentMethodKey === "transfer";

  return (
    <>
    <FormDialogShell
      open={isOpen}
      onOpenChange={onOpenChange}
      title={requestTitle}
      description={requestSubtitle}
      icon={FileText}
      size="xl"
      headerExtra={
        <>
          <RequestStatusBadge status={request.requestStatus} label={statusLabel} />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 gap-2 rounded-xl"
            onClick={() => {
              try {
                downloadRequestPdfFromCompleteRequest(request);
                toast.success("PDF descargado");
              } catch (error) {
                console.error(error);
                toast.error("No se pudo generar el PDF");
              }
            }}
          >
            <FileDown className="h-4 w-4" />
            PDF
          </Button>
        </>
      }
      bodyClassName="bg-[#F4F7FB]"
      footer={
        <>
          {showAdminValidationActions ? (
            <div className="mr-auto flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                className="h-11 rounded-xl"
                onClick={() => handleAdminValidation("approved")}
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Aprobar comprobante
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="h-11 rounded-xl"
                onClick={() => handleAdminValidation("rejected")}
              >
                <XCircle className="mr-2 h-4 w-4" />
                Rechazar comprobante
              </Button>
            </div>
          ) : null}
          <DialogFooterActions
            onCancel={() => onOpenChange(false)}
            cancelLabel="Cerrar"
            submitLabel={
              canRegisterDelivery
                ? "Guardar entrega"
                : !isDistributor
                  ? "Guardar cambios"
                  : undefined
            }
            submitForm={
              canRegisterDelivery
                ? "distributor-delivery-form"
                : !isDistributor
                  ? "request-management-form"
                  : undefined
            }
          />
        </>
      }
    >
      <div className="space-y-5 p-6">
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {request.infoService?.type !== "node--property_certification" && (
              <PatientDataCard
                type={request.infoService?.type || "Sin tipo"}
                fullName={getFullName()}
                documentType={
                  request.applicant?.documentType?.name || "Sin tipo"
                }
                documentNumber={
                  request.applicant?.documentNumber || "Sin documento"
                }
                phone={getPhoneNumber()}
                address={getAddress()}
                municipality={"Sin municipio"} // CompleteRequest doesn't have municipality yet, keep placeholder or add if needed
              />
            )}

            {request.infoService?.type === "node--water_sample_fridge" && (
              <WaterSampleFridgeInfo request={request} />
            )}

            <RequestDetailCard
              type={request.infoService?.type || "Sin tipo"}
              request={request}
              serviceType={request.subservice?.name || "Sin subservicio"}
              eps={getEps()}
              drugstore={getDrugstore()}
              observations={
                request.field_observations ||
                (request.infoService?.type === "node--request_medication"
                  ? request.infoService.observations
                  : request.infoService?.type === "node--water_sample_fridge"
                  ? (request.infoService as WaterSampleFridgeInfoService)
                      .observations
                  : request.infoService?.type === "node--property_certification"
                  ? (request.infoService as any).observations
                  : undefined) ||
                "Sin observaciones"
              }
            />

            {(Array.isArray(request.data) && request.data.length > 0) ||
            (isDetailLoading && !request.data) ? (
              <DetailSectionCard title="Datos del servicio">
                {isDetailLoading && (!request.data || request.data.length === 0) ? (
                  <div className="animate-pulse space-y-3">
                    <div className="h-10 w-full rounded bg-gray-100" />
                    <div className="h-10 w-full rounded bg-gray-100" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {request.data
                    ?.sort(
                      (a, b) => (a.field?.order ?? 0) - (b.field?.order ?? 0)
                    )
                    .map((d) => {
                      const field = d.field as any;
                      const optionsRaw = field?.options || {};
                      const items: { label: string; value: string }[] =
                        Array.isArray(optionsRaw.items) ? optionsRaw.items : [];
                      let displayValue: string = "";

                      if (field?.type === "Select" && items.length > 0) {
                        const match = items.find(
                          (opt) => opt.value === d.value
                        );
                        displayValue = match
                          ? match.label
                          : (d.value as string) ?? "";
                      } else if (typeof d.value === "boolean") {
                        displayValue = d.value ? "Sí" : "No";
                      } else if (Array.isArray(d.value)) {
                        displayValue = d.value.join(", ");
                      } else if (
                        d.value === null ||
                        d.value === undefined
                      ) {
                        displayValue = "";
                      } else if (typeof d.value === "object") {
                        displayValue = JSON.stringify(d.value);
                      } else {
                        displayValue = String(d.value);
                      }

                      const rawUrl =
                        typeof d.value === "string" ? d.value : undefined;
                      const href = rawUrl;

                      const isFileField = field?.type === "File";

                      return (
                        <div
                          key={d.id}
                          className="rounded-xl border border-slate-200/80 bg-slate-50 p-3"
                        >
                          <div className="text-xs text-slate-500">
                            {field?.name || "Campo"}
                          </div>
                          <div className="text-sm font-medium text-slate-900 mt-0.5">
                            {isFileField && href ? (
                              <button
                                type="button"
                                className="text-sky-600 hover:text-sky-700 underline cursor-pointer"
                                onClick={() => {
                                  window.open(href, "_blank");
                                }}
                              >
                                Ver archivo
                              </button>
                            ) : (
                              displayValue
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </DetailSectionCard>
            ) : null}
        </div>

        {(request.addressSnapshot ||
          (request.attachmentGroups?.length ?? 0) > 0 ||
          request.adminValidationStatus) && (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {request.addressSnapshot && (
              <DetailSectionCard title="Dirección confirmada">
                <div className="space-y-2 text-sm text-slate-600">
                  <p className="font-semibold text-slate-900">
                    {request.addressSnapshot.raw}
                  </p>
                  <p className="text-xs text-slate-500">
                    Fuente:{" "}
                    {request.addressSnapshot.source === "user_edit"
                      ? "Editada por el usuario"
                      : "Perfil del cliente"}
                  </p>
                </div>
              </DetailSectionCard>
            )}

            {(request.attachmentGroups?.length ?? 0) > 0 && (
              <AttachmentsCard
                type={request.infoService?.type || "node--request"}
                groups={request.attachmentGroups?.map((group) => ({
                  key: group.key,
                  title: group.title,
                  items: group.items.map((item) => ({
                    id: item.id,
                    url: item.url,
                    label: item.label,
                    alt: item.label,
                    kind: item.kind,
                    fieldId: item.fieldId,
                    fieldName: item.fieldName,
                  })),
                }))}
              />
            )}

            {request.adminValidationStatus && (
              <DetailSectionCard title="Validación administrativa">
                <div className="space-y-3 text-sm text-slate-600">
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 space-y-1">
                    <p>
                      <span className="font-semibold text-slate-900">Estado:</span>{" "}
                      {adminValidationStatusLabel}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-900">Flujo:</span>{" "}
                      {request.flowStatus || "Sin etapa"}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-900">Pago:</span>{" "}
                      {request.paymentFlowStatus || paymentMethodLabel}
                    </p>
                    {request.adminValidationReason && (
                      <p>
                        <span className="font-semibold text-slate-900">Motivo:</span>{" "}
                        {request.adminValidationReason}
                      </p>
                    )}
                  </div>
                </div>
              </DetailSectionCard>
            )}
          </div>
        )}

        {request.evidenceUrl && (
          <DetailSectionCard title="Evidencia de entrega" icon={Image}>
            <div className="flex flex-col items-center gap-4 rounded-xl border border-slate-200/80 bg-slate-50 p-4">
              <img
                src={request.evidenceUrl}
                alt="Evidencia de entrega"
                className="max-h-[400px] h-auto max-w-full rounded-lg object-contain"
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
        )}

        {canRegisterDelivery ? (
          <DetailSectionCard title="Registrar entrega con fotos">
            <DistributorDeliveryForm
              requestId={request.id}
              initialObservations={request.field_observations}
              onPreviewImage={(url, caption) => setPreviewImage({ url, caption })}
              onSuccess={() => onOpenChange(false)}
              hideSubmitButton
            />
          </DetailSectionCard>
        ) : null}

        {!canRegisterDelivery && request?.distributor && !isDeliveryClosed ? (
          <DetailSectionCard title="Fotos de radicado y evidencia">
            <div className="space-y-1.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
              <p className="font-semibold text-sky-900">Subida por el repartidor asignado</p>
              <p className="text-xs text-sky-700 leading-relaxed">
                Las fotos las sube el repartidor asignado ({request.distributor.name}) desde{" "}
                <strong className="text-sky-900">Mis Entregas</strong> en el menú lateral, al marcar la solicitud como
                completada.
              </p>
            </div>
          </DetailSectionCard>
        ) : null}

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <PaymentPriorityCard
              priority={
                request.infoService?.priority ? "prioritario" : "normal"
              }
              paymentMethod={paymentMethodLabel}
            />

            {!isDistributor && (
              <RequestManagementCard
                serviceValue={request.field_service_value || 0}
                logisticsCost={request.field_logistics_costs || 0}
                assignedDistributor={request.distributor?.id || ""}
                distributors={distributorsList}
                onSave={handleSave}
                hideSubmitButton
              />
            )}
        </div>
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
