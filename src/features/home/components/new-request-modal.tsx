"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, ChevronsUpDown } from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";
import { Calendar as CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

import { useQuery, useMutation, useConvex } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import type { RequestDataDto } from "../types/request";
import type { Service } from "@/features/config/types";
import { toast } from "sonner";
import { downloadRequestPdf } from "../utils/request-pdf";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { CustomerFormDialog } from "@/features/client/components/customer-dialog";
import { RequiredDot } from "@/components/common/required-dot";
import { FormDialogShell } from "@/components/common/form-dialog-shell";
import { DialogFooterActions } from "@/components/common/dialog-footer-actions";
import { DialogSectionHeader } from "@/components/common/dialog-section-header";

interface NewRequestModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

function parseDateFromString(value: string): Date | undefined {
  const parts = value.split("-");
  if (parts.length !== 3) return undefined;
  const [yearStr, monthStr, dayStr] = parts;
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

function formatDateToString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

interface Applicant {
  id: string;
  fullName: string;
  documentNumber: string;
}

// Schema base de validación
const baseFormSchema = z.object({
  applicationNumber: z.string().optional(),
  applicantId: z.string().min(1, "El cliente es requerido"),
  serviceId: z.string().min(1, "El tipo de servicio es requerido"),
  entryDate: z.string().min(1, "La fecha de entrada es requerida"),
  priorityValue: z.number().optional(),
  priorityEstimatedHours: z.number().optional(),
  paymentMethod: z.string().optional(),
  isPrioritized: z.boolean().optional(),
  serviceValue: z.number().optional(),
  estimatedHours: z.number().optional(),
});

// Función para crear un schema dinámico basado en los campos del servicio
const createDynamicFormSchema = (service: Service | null) => {
  if (!service || !service.fields || service.fields.length === 0) {
    return baseFormSchema;
  }

  const dynamicFields: Record<string, z.ZodTypeAny> = {};

  service.fields.forEach((field) => {
    if (!field.status) return;

    let fieldSchema: z.ZodTypeAny;

    // Mapeo de tipos de campo a validaciones Zod
    switch (field.type) {
      case "Boolean":
        fieldSchema = z.boolean().optional();
        break;
      case "Number":
        // Los inputs numéricos html devuelven strings a veces, o numbers
        // Aquí asumiremos string que se puede parsear, o number directo
        fieldSchema = z.string().or(z.number()).optional();
        if (field.required) {
          fieldSchema = z
            .string()
            .min(1, `${field.name} es requerido`)
            .or(z.number());
        }
        break;
      case "Date":
        fieldSchema = z.string().optional();
        if (field.required) {
          fieldSchema = z.string().min(1, `${field.name} es requerido`);
        }
        break;
      case "File":
        // Para archivos, asumimos que se manejan aparte o suben URL
        // Por simplicidad en este refactor, usaremos string (URL) o File object
        // Ajustar según implementación de upload
        fieldSchema = z.any().optional();
        if (field.required) {
          fieldSchema = z.any().refine((val) => val, {
            message: `${field.name} es requerido`,
          });
        }
        break;
      default: // Text, Select, etc.
        fieldSchema = z.string().optional();
        if (field.required) {
          fieldSchema = z.string().min(1, `${field.name} es requerido`);
        }
    }

    dynamicFields[field.id] = fieldSchema;
  });

  return baseFormSchema.extend(dynamicFields);
};

export function NewRequestModal({
  isOpen,
  onOpenChange,
  onSuccess,
}: NewRequestModalProps) {
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [error] = useState<string | null>(null);
  
  // Estado para el modal de crear cliente
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [uploadingFieldId, setUploadingFieldId] = useState<string | null>(null);
  const [uploadedFilesByField, setUploadedFilesByField] = useState<
    Record<string, { storageId: string; url: string; fileName: string }>
  >({});

  const createRequest = useMutation(api.requests.create);
  const generateUploadUrl = useMutation(api.files.generateUploadUrl);
  const convex = useConvex();
  
  const applicantsData = useQuery(api.profiles.list, { customersOnly: true }) || [];
  const servicesData = useQuery(api.services.listAll) || [];
  
  const applicants: Applicant[] = applicantsData ? applicantsData.map((p: any) => ({
      id: p._id,
      fullName: p.fullName,
      documentNumber: p.documentNumber
  })) : [];

  const services: Service[] = servicesData ? servicesData.map((s: any) => ({
      ...s,
      id: s._id,
      fields: s.fields ? s.fields.map((f: any) => ({ ...f, id: f._id })) : []
  })) : [];

  // Formulario con resolver dinámico
  const form = useForm<z.infer<ReturnType<typeof createDynamicFormSchema>>>({
    resolver: async (values, context, options) => {
      const schema = createDynamicFormSchema(selectedService);
      return zodResolver(schema)(values, context, options);
    },
    defaultValues: {
      applicantId: "",
      serviceId: "",
      entryDate: new Date().toISOString().split("T")[0],
      priorityValue: 0,
      priorityEstimatedHours: 0,
      paymentMethod: "",
      isPrioritized: false,
      serviceValue: 0,
      estimatedHours: 0,
    },
  });

  // El número de solicitud lo asigna el backend: consecutivo desde 0001.
  useEffect(() => {
    if (!isOpen) {
      // Reset form on close
      form.reset();
      setSelectedService(null);
      setUploadedFilesByField({});
    }
  }, [isOpen, form]);

  const handleServiceChange = (serviceId: string) => {
    const service = services.find((s) => s.id === serviceId) || null;
    setSelectedService(service);
    form.setValue("serviceId", serviceId);
    if (service) {
      // Load service value from price
      form.setValue("serviceValue", service.price || 0);
      
      // Load estimated hours from service
      if (service.estimatedHours) {
        form.setValue("estimatedHours", service.estimatedHours);
      } else {
        form.setValue("estimatedHours", 0);
      }
      
      // Load priority value if service supports priority
      if (service.hasPriority && service.priorityPrice) {
        form.setValue("priorityValue", service.priorityPrice);
      } else {
        form.setValue("priorityValue", 0);
      }
      
      // Load priority hours if service supports priority
      if (service.hasPriority && service.priorityHours) {
        form.setValue("priorityEstimatedHours", service.priorityHours);
      } else {
        form.setValue("priorityEstimatedHours", 0);
      }
      
      // If service doesn't support priority, disable the priority toggle and clear values
      if (!service.hasPriority) {
        form.setValue("isPrioritized", false);
        form.setValue("priorityValue", 0);
        form.setValue("priorityEstimatedHours", 0);
      }
    }
  };
  
  const handleFileUpload = async (
    file: File
  ): Promise<{ storageId: string; url: string; fileName: string }> => {
    const postUrl = await generateUploadUrl();
    const result = await fetch(postUrl, {
      method: "POST",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
    if (!result.ok) {
      throw new Error("No se pudo subir el archivo");
    }
    const { storageId } = (await result.json()) as { storageId: Id<"_storage"> };
    const url = (await convex.query(api.files.getFileUrl, { storageId })) ?? "";
    return { storageId: String(storageId), url, fileName: file.name };
  };

  const onSubmit = async (values: any) => {
    try {
      // Construir data dinámica y adjuntos de campos tipo File
      const requestData: RequestDataDto[] = [];
      const requestAttachments: Array<{
        fileName: string;
        url: string;
        storageId?: string;
        fieldId?: Id<"serviceFields">;
        kind?: string;
      }> = [];

      if (selectedService?.fields) {
        selectedService.fields.forEach((field) => {
          if (!field.status) return;

          const value = values[field.id];
          if (value !== undefined && value !== null && value !== "") {
            requestData.push({
              fieldId: field.id,
              value: value,
            });
          }

          if (field.type === "File") {
            const uploaded = uploadedFilesByField[field.id];
            if (uploaded) {
              requestAttachments.push({
                fileName: uploaded.fileName,
                url: uploaded.url,
                storageId: uploaded.storageId,
                fieldId: field.id as Id<"serviceFields">,
                kind: "service_field",
              });
            }
          }
        });
      }

      // Convertir string a Id
      const applicantId = values.applicantId as Id<"profiles">;
      const serviceId = values.serviceId as Id<"services">;

      const payload = {
        applicantId,
        serviceId,
        entryDate: new Date(values.entryDate).getTime(),
        data: requestData.map((d) => ({
          fieldId: d.fieldId as Id<"serviceFields">,
          value: d.value,
        })),
        paymentMethod: values.paymentMethod || undefined,
        isPrioritized: values.isPrioritized ?? false,
        requestStatus: "EnProceso",
        attachments: requestAttachments,
        serviceValue: values.serviceValue,
        // Include priority value and estimated hours when prioritized
        prioritizedValue: values.isPrioritized ? values.priorityValue || 0 : undefined,
        estimatedPrioritizedHour: values.isPrioritized
          ? values.priorityEstimatedHours || undefined
          : undefined,
        estimatedApplicationHour: values.estimatedHours,
      };

      const result = await createRequest(payload);

      try {
        const fullRequest = await convex.query(api.requests.get, { id: result.requestId });
        if (fullRequest) {
          downloadRequestPdf(fullRequest);
        }
      } catch (pdfError) {
        console.error("PDF generation failed:", pdfError);
      }
      
      toast.success("Solicitud creada. Se descargó el PDF para imprimir.");
      onOpenChange(false);
      onSuccess();
      form.reset();
      
    } catch (error: any) {
        console.error("Error submitting form", error);
        toast.error("Error al crear la solicitud");
    }
  };

  const handleOpenChangeWrapper = (open: boolean) => {
    onOpenChange(open);
  };

  if (!isOpen) return null;

  return (
    <>
    <FormDialogShell
      open={isOpen}
      onOpenChange={handleOpenChangeWrapper}
      title="Nueva Solicitud"
      description="Completa la información para crear una nueva solicitud. Los campos cambiarán según el servicio seleccionado."
      icon={Plus}
      size="lg"
      footer={
        <DialogFooterActions
          onCancel={() => onOpenChange(false)}
          submitLabel="Crear Solicitud"
          submitForm="new-request-form"
        />
      }
    >
      {error ? (
        <div className="mx-6 mt-5 rounded-xl border border-red-200 bg-red-50 p-3">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      ) : null}

      <Form {...form}>
        <form
          id="new-request-form"
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6 px-6 py-5"
        >
          <DialogSectionHeader title="Información general" />
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 md:col-span-1">
                <FormLabel className="text-xs text-muted-foreground uppercase tracking-wider font-bold mb-1 block">
                    Número de Solicitud
                </FormLabel>
                <div className="p-2 bg-muted rounded-md text-sm text-muted-foreground">
                    Se asigna automáticamente al guardar
                </div>
              </div>

              <FormField
                control={form.control}
                name="entryDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fecha de Entrada <RequiredDot /></FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        {...field}
                        value={(field.value as string) ?? ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Selección de Cliente y Servicio */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {/* Cliente */}
               <FormField
                  control={form.control}
                  name="applicantId"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Cliente <RequiredDot /></FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className={`w-full justify-between ${
                                !field.value && "text-muted-foreground"
                              }`}
                            >
                              {field.value
                                ? applicants.find(
                                    (customer) => customer.id === field.value
                                  )?.fullName
                                : "Seleccionar cliente"}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-[300px] p-0">
                          <Command>
                            <CommandInput placeholder="Buscar cliente..." />
                            <CommandList>
                              <CommandEmpty>No se encontró cliente.</CommandEmpty>
                              <CommandGroup>
                                {applicants.map((customer) => (
                                  <CommandItem
                                    value={customer.fullName}
                                    key={customer.id}
                                    onSelect={() => {
                                      form.setValue("applicantId", customer.id);
                                    }}
                                  >
                                    <div className="flex flex-col">
                                      <span>{customer.fullName}</span>
                                      <span className="text-xs text-gray-500">
                                        {customer.documentNumber}
                                      </span>
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <div className="mt-1">
                        <Button
                            type="button"
                            variant="link"
                            className="p-0 h-auto text-xs"
                            onClick={() => setIsCustomerModalOpen(true)}
                        >
                            + Crear nuevo cliente
                        </Button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Servicio */}
                <FormField
                  control={form.control}
                  name="serviceId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Servicio <RequiredDot /></FormLabel>
                      <Select
                        onValueChange={handleServiceChange}
                        defaultValue={field.value as string | undefined}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Seleccionar servicio" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {services.map((service) => (
                            <SelectItem key={service.id} value={service.id}>
                              {service.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
            </div>

            {/* Campos Dinámicos del Servicio */}
            {selectedService && selectedService.fields && selectedService.fields.length > 0 && (
                <div className="space-y-4 border rounded-md p-4 bg-gray-50/50">
                    <h3 className="text-sm font-medium border-b pb-2 mb-4">
                        Información del Servicio: {selectedService.name}
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {selectedService.fields
                          .filter((f) => f.status)
                          .sort((a, b) => a.order - b.order)
                          .map((field) => (
                            <FormField
                              key={field.id}
                              control={form.control}
                              name={field.id}
                              render={({ field: formField }) => {
                                const fieldType = field.type;
                                if (fieldType === "Boolean") {
                                  return (
                                    <FormItem>
                                      <FormLabel>
                                        {field.name}
                                        {field.required && <RequiredDot />}
                                      </FormLabel>
                                      <FormControl>
                                        <div className="flex items-center space-x-2">
                                          <Switch
                                            checked={formField.value === true}
                                            onCheckedChange={formField.onChange}
                                          />
                                          <span className="text-sm text-muted-foreground">
                                            {formField.value ? "Sí" : "No"}
                                          </span>
                                        </div>
                                      </FormControl>
                                      {field.description && (
                                        <p className="text-[0.8rem] text-muted-foreground">
                                          {field.description}
                                        </p>
                                      )}
                                      <FormMessage />
                                    </FormItem>
                                  );
                                }

                                if (fieldType === "Select") {
                                  const optionsRaw = (field.options as any) || {};
                                  const items: { label: string; value: string }[] =
                                    Array.isArray(optionsRaw.items)
                                      ? optionsRaw.items
                                      : [];

                                  return (
                                    <FormItem>
                                      <FormLabel>
                                        {field.name}
                                        {field.required && <RequiredDot />}
                                      </FormLabel>
                                      <FormControl>
                                        <Select
                                          onValueChange={formField.onChange}
                                          value={
                                            (formField.value as string | undefined) ??
                                            ""
                                          }
                                        >
                                          <FormControl>
                                            <SelectTrigger>
                                              <SelectValue placeholder="Seleccionar..." />
                                            </SelectTrigger>
                                          </FormControl>
                                          <SelectContent>
                                            {items.map((opt) => (
                                              <SelectItem
                                                key={opt.value}
                                                value={opt.value}
                                              >
                                                {opt.label}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      </FormControl>
                                      {field.description && (
                                        <p className="text-[0.8rem] text-muted-foreground">
                                          {field.description}
                                        </p>
                                      )}
                                      <FormMessage />
                                    </FormItem>
                                  );
                                }

                                if (fieldType === "File") {
                                  const uploadedMeta = uploadedFilesByField[field.id];
                                  const href = uploadedMeta?.url;
                                  const isUploading = uploadingFieldId === field.id;

                                  return (
                                    <FormItem>
                                      <FormLabel>
                                        {field.name}
                                        {field.required && <RequiredDot />}
                                      </FormLabel>
                                      <FormControl>
                                        <div className="flex flex-col gap-2">
                                          <Input
                                            type="file"
                                            accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
                                            disabled={isUploading}
                                            onChange={async (e) => {
                                              const file =
                                                e.target.files?.[0] || null;
                                              if (!file) return;
                                              try {
                                                setUploadingFieldId(field.id);
                                                const uploaded =
                                                  await handleFileUpload(file);
                                                setUploadedFilesByField((prev) => ({
                                                  ...prev,
                                                  [field.id]: uploaded,
                                                }));
                                                formField.onChange(uploaded.storageId);
                                                toast.success(
                                                  `Archivo "${uploaded.fileName}" subido correctamente`
                                                );
                                              } catch {
                                                toast.error(
                                                  "Error al subir el archivo"
                                                );
                                              } finally {
                                                setUploadingFieldId(null);
                                                e.target.value = "";
                                              }
                                            }}
                                          />
                                          {uploadedMeta ? (
                                            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs">
                                              <span className="truncate text-slate-700 font-medium">
                                                {uploadedMeta.fileName}
                                              </span>
                                              {href ? (
                                                <Button
                                                  type="button"
                                                  variant="outline"
                                                  size="sm"
                                                  className="h-7 px-2.5 text-xs"
                                                  onClick={() => {
                                                    window.open(href, "_blank");
                                                  }}
                                                >
                                                  Ver archivo
                                                </Button>
                                              ) : null}
                                            </div>
                                          ) : null}
                                        </div>
                                      </FormControl>
                                      {field.description && (
                                        <p className="text-[0.8rem] text-muted-foreground">
                                          {field.description}
                                        </p>
                                      )}
                                      <FormMessage />
                                    </FormItem>
                                  );
                                }

                                if (fieldType === "Date") {
                                  const valueString =
                                    typeof formField.value === "string"
                                      ? formField.value
                                      : "";
                                  const dateValue = valueString
                                    ? parseDateFromString(valueString)
                                    : undefined;

                                  return (
                                    <FormItem className="flex flex-col">
                                      <FormLabel>
                                        {field.name}
                                        {field.required && <RequiredDot />}
                                      </FormLabel>
                                      <Popover>
                                        <PopoverTrigger asChild>
                                          <FormControl>
                                            <Button
                                              variant="outline"
                                              className={cn(
                                                "w-full justify-start text-left font-normal",
                                                !dateValue &&
                                                  "text-muted-foreground"
                                              )}
                                            >
                                              <CalendarIcon className="mr-2 h-4 w-4" />
                                              {dateValue
                                                ? dateValue.toLocaleDateString()
                                                : "Seleccionar fecha"}
                                            </Button>
                                          </FormControl>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0">
                                          <Calendar
                                            mode="single"
                                            selected={dateValue}
                                            onSelect={(date) => {
                                              if (date) {
                                                const formatted =
                                                  formatDateToString(date);
                                                formField.onChange(formatted);
                                              } else {
                                                formField.onChange("");
                                              }
                                            }}
                                          />
                                        </PopoverContent>
                                      </Popover>
                                      {field.description && (
                                        <p className="text-[0.8rem] text-muted-foreground">
                                          {field.description}
                                        </p>
                                      )}
                                      <FormMessage />
                                    </FormItem>
                                  );
                                }

                                return (
                                  <FormItem>
                                    <FormLabel>
                                      {field.name}
                                      {field.required && <RequiredDot />}
                                    </FormLabel>
                                    <FormControl>
                                      <Input
                                        type={
                                          field.type === "Number"
                                            ? "number"
                                            : "text"
                                        }
                                        {...formField}
                                        value={(formField.value as string) ?? ""}
                                      />
                                    </FormControl>
                                    {field.description && (
                                      <p className="text-[0.8rem] text-muted-foreground">
                                        {field.description}
                                      </p>
                                    )}
                                    <FormMessage />
                                  </FormItem>
                                );
                              }}
                            />
                          ))}
                    </div>
                </div>
            )}

            {/* Valor del Servicio */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="serviceValue"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valor del servicio</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0"
                        {...field}
                        value={field.value as number | string | undefined}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Gestión de Solicitud */}
            <DialogSectionHeader title="Gestión de solicitud" description="Seleccione los ajustes de su solicitud" />
            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <FormItem className="grid gap-2">
                      <FormLabel>Método de pago</FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={field.onChange}
                          value={(field.value as string) ?? ""}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Seleccione un método" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="tarjeta">
                              Tarjeta de crédito/débito
                            </SelectItem>
                            <SelectItem value="online">
                              Pago en línea
                            </SelectItem>
                            <SelectItem value="transferencia">
                              Transferencia bancaria
                            </SelectItem>
                            <SelectItem value="efectivo">
                              Efectivo
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isPrioritized"
                  render={({ field }) => {
                    const supportsPriority = selectedService?.hasPriority === true;
                    
                    return (
                      <FormItem className="grid gap-2">
                        <FormLabel>Solicitud prioritaria</FormLabel>
                        <FormControl>
                          <div className="flex items-center gap-3">
                            <Switch
                              checked={Boolean(field.value)}
                              onCheckedChange={field.onChange}
                              disabled={!supportsPriority}
                            />
                            <span className="text-xs text-gray-500">
                              {supportsPriority 
                                ? "¿Es una solicitud prioritaria?" 
                                : "Este servicio no soporta prioridad"}
                            </span>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
              </div>
            </div>
          </form>
        </Form>
    </FormDialogShell>
      
      {/* Modal para crear cliente */}
      <CustomerFormDialog
        isOpen={isCustomerModalOpen}
        onOpenChange={setIsCustomerModalOpen}
        mode="create"
        onCancel={() => setIsCustomerModalOpen(false)}
        onSuccess={() => {
          // Recargar lista de clientes - Convex lo hace automáticamente
        }}
      />
    </>
  );
}
