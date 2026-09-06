import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Camera, FileSignature, ImagePlus, Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import type { Id } from "@convex/_generated/dataModel";

const ALLOWED_EXTENSIONS = ["png", "gif", "jpg", "jpeg", "webp"];
// El documento firmado puede llegar escaneado en PDF.
const ALLOWED_DOCUMENT_EXTENSIONS = [...ALLOWED_EXTENSIONS, "pdf"];

const VISIT_OUTCOME_OPTIONS = [
  { value: "Atendida" as const, label: "✅ Completada" },
  { value: "Incompleta" as const, label: "⚠️ Completada parcialmente" },
  { value: "EnProceso" as const, label: "❌ No completada" },
] as const;

type VisitOutcome = (typeof VISIT_OUTCOME_OPTIONS)[number]["value"];

function getVisitOutcomeLabel(outcome: VisitOutcome): string {
  return VISIT_OUTCOME_OPTIONS.find((option) => option.value === outcome)?.label ?? outcome;
}


type DeliveryAttachmentInput = {
  storageId: Id<"_storage">;
  fileName: string;
  mimeType?: string;
  kind: "delivery_radicado" | "delivery_photo" | "delivery_signed_document";
};

export function DistributorDeliveryForm({
  requestId,
  initialObservations,
  onSuccess,
  onPreviewImage,
  formId = "distributor-delivery-form",
  hideSubmitButton = false,
}: {
  requestId: string;
  initialObservations?: string;
  onSuccess?: () => void;
  onPreviewImage?: (url: string, caption: string) => void;
  formId?: string;
  hideSubmitButton?: boolean;
}) {
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [signedDocumentFile, setSignedDocumentFile] = useState<File | null>(null);
  const [additionalFiles, setAdditionalFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [outcome, setOutcome] = useState<VisitOutcome>("Atendida");
  const [observations, setObservations] = useState(initialObservations ?? "");

  const generateUploadUrl = useMutation(api.files.generateUploadUrl);
  const distributorUpdateRequest = useMutation(api.requests.distributorUpdateRequest);
  const deliveryRequirements = useQuery(api.requests.getDeliveryRequirements, {
    id: requestId as Id<"requests">,
  });

  const requiresFilingPhoto = deliveryRequirements?.requiresFilingPhoto === true;
  const receiptLabel = requiresFilingPhoto
    ? "Foto del radicado / sello de recibido (obligatoria)"
    : "Foto del recibido o de la entrega (obligatoria)";
  const receiptCaption = requiresFilingPhoto ? "Radicado" : "Recibido";

  const validateFile = (file: File, allowed: string[] = ALLOWED_EXTENSIONS) => {
    const fileExtension = file.name.split(".").pop()?.toLowerCase();
    if (!fileExtension || !allowed.includes(fileExtension)) {
      throw new Error(`Formato no válido. Solo: ${allowed.join(", ")}`);
    }
  };

  const uploadFile = async (file: File) => {
    const postUrl = await generateUploadUrl();
    const result = await fetch(postUrl, {
      method: "POST",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!result.ok) throw new Error(`No se pudo subir ${file.name}`);
    const { storageId } = await result.json();
    return {
      storageId: storageId as Id<"_storage">,
      fileName: file.name,
      mimeType: file.type,
    };
  };

  const pickSingleFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (file: File) => void,
    allowed: string[] = ALLOWED_EXTENSIONS
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      validateFile(file, allowed);
      setter(file);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Archivo no válido");
    }
    e.target.value = "";
  };

  const handleAdditionalFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    try {
      files.forEach((file) => validateFile(file));
      setAdditionalFiles((prev) => [...prev, ...files]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Archivo no válido");
    }
    e.target.value = "";
  };

  const renderPreview = (file: File, onRemove: () => void, caption: string) => (
    <div
      className="relative rounded-lg overflow-hidden border border-blue-100 aspect-video bg-blue-50/30 cursor-pointer hover:ring-2 hover:ring-blue-500/50 transition-all group"
      onClick={() => onPreviewImage?.(URL.createObjectURL(file), caption)}
    >
      <img
        src={URL.createObjectURL(file)}
        className="w-full h-full object-cover"
        alt={caption}
      />
      <Button
        type="button"
        variant="destructive"
        size="icon"
        className="absolute top-2 right-2 h-6 w-6 rounded-full z-10"
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
      >
        <X className="h-3 w-3" />
      </Button>
    </div>
  );

  const renderFileChip = (file: File, onRemove: () => void) => (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/30 px-3 py-2 text-sm text-blue-900">
      <span className="truncate">{file.name}</span>
      <Button
        type="button"
        variant="destructive"
        size="icon"
        className="h-6 w-6 shrink-0 rounded-full"
        onClick={onRemove}
      >
        <X className="h-3 w-3" />
      </Button>
    </div>
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (outcome === "Atendida" && !receiptFile) {
      toast.error(
        requiresFilingPhoto
          ? "Adjunta la foto del radicado o sello de recibido"
          : "Adjunta la foto del recibido o de la entrega"
      );
      return;
    }

    if ((outcome === "Incompleta" || outcome === "EnProceso") && !observations.trim()) {
      toast.error("Escribe qué pasó con la solicitud");
      return;
    }

    setIsSubmitting(true);
    try {
      const deliveryAttachments: DeliveryAttachmentInput[] = [];

      if (outcome === "Atendida") {
        if (receiptFile) {
          deliveryAttachments.push({
            ...(await uploadFile(receiptFile)),
            kind: requiresFilingPhoto ? "delivery_radicado" : "delivery_photo",
          });
        }
        if (signedDocumentFile) {
          deliveryAttachments.push({
            ...(await uploadFile(signedDocumentFile)),
            kind: "delivery_signed_document",
          });
        }
        for (const file of additionalFiles) {
          deliveryAttachments.push({ ...(await uploadFile(file)), kind: "delivery_photo" });
        }
      }

      await distributorUpdateRequest({
        id: requestId as Id<"requests">,
        requestStatus: outcome,
        observations: observations.trim() || undefined,
        evidenceStorageId: deliveryAttachments[0]?.storageId,
        deliveryAttachments: deliveryAttachments.length > 0 ? deliveryAttachments : undefined,
      });

      toast.success(
        outcome === "Atendida"
          ? "Entrega registrada como completada"
          : outcome === "Incompleta"
            ? "Entrega registrada como completada parcialmente"
            : "Entrega registrada como no completada"
      );
      setReceiptFile(null);
      setSignedDocumentFile(null);
      setAdditionalFiles([]);
      onSuccess?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-lg border border-blue-100 bg-blue-50/40 px-4 py-3 text-sm text-blue-900">
        Sube aquí la foto del recibido o de la entrega. Si te firman el documento, adjúntalo también.
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-semibold uppercase text-gray-500">Resultado de la visita</Label>
        <Select
          value={outcome}
          onValueChange={(value) => setOutcome(value as VisitOutcome)}
        >
          <SelectTrigger className="h-10 bg-white">
            <SelectValue>{getVisitOutcomeLabel(outcome)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {VISIT_OUTCOME_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-semibold uppercase text-gray-500">Observaciones</Label>
        <Textarea
          value={observations}
          onChange={(e) => setObservations(e.target.value)}
          className="min-h-[80px] resize-none bg-white"
          placeholder="Notas de la entrega o motivo si quedó pendiente"
        />
      </div>

      {outcome === "Atendida" ? (
        <div className="space-y-3">
          {requiresFilingPhoto ? (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
              Este servicio siempre requiere radicado: la foto del sello de recibido es obligatoria.
            </p>
          ) : null}

          {receiptFile ? renderPreview(receiptFile, () => setReceiptFile(null), receiptCaption) : null}
          <div>
            <input
              type="file"
              id={`receipt-form-${requestId}`}
              className="hidden"
              accept=".png,.gif,.jpg,.jpeg,.webp"
              disabled={isSubmitting}
              onChange={(e) => pickSingleFile(e, setReceiptFile)}
            />
            <label
              htmlFor={`receipt-form-${requestId}`}
              className="flex items-center justify-center gap-2 w-full p-3 rounded-xl border-2 border-dashed border-amber-200 hover:bg-amber-50 cursor-pointer text-sm text-amber-800"
            >
              <Camera className="h-4 w-4" />
              {receiptLabel}
            </label>
          </div>

          {signedDocumentFile
            ? renderFileChip(signedDocumentFile, () => setSignedDocumentFile(null))
            : null}
          <div>
            <input
              type="file"
              id={`signed-document-form-${requestId}`}
              className="hidden"
              accept=".png,.gif,.jpg,.jpeg,.webp,.pdf"
              disabled={isSubmitting}
              onChange={(e) =>
                pickSingleFile(e, setSignedDocumentFile, ALLOWED_DOCUMENT_EXTENSIONS)
              }
            />
            <label
              htmlFor={`signed-document-form-${requestId}`}
              className="flex items-center justify-center gap-2 w-full p-3 rounded-xl border-2 border-dashed border-gray-200 hover:bg-gray-50 cursor-pointer text-sm text-gray-600"
            >
              <FileSignature className="h-4 w-4" />
              Documento firmado (opcional)
            </label>
          </div>

          {additionalFiles.map((file, index) =>
            renderPreview(file, () => {
              setAdditionalFiles((prev) => prev.filter((_, i) => i !== index));
            }, `Adicional ${index + 1}`)
          )}
          <div>
            <input
              type="file"
              id={`additional-form-${requestId}`}
              className="hidden"
              multiple
              accept=".png,.gif,.jpg,.jpeg,.webp"
              disabled={isSubmitting}
              onChange={handleAdditionalFilesChange}
            />
            <label
              htmlFor={`additional-form-${requestId}`}
              className="flex items-center justify-center gap-2 w-full p-3 rounded-xl border-2 border-dashed border-gray-200 hover:bg-gray-50 cursor-pointer text-sm text-gray-600"
            >
              <ImagePlus className="h-4 w-4" />
              Fotos adicionales (opcional)
            </label>
          </div>
        </div>
      ) : null}

      {!hideSubmitButton ? (
        <Button type="submit" className="h-11 w-full rounded-xl" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Guardando...
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" />
              Guardar entrega con fotos
            </>
          )}
        </Button>
      ) : null}
    </form>
  );
}
