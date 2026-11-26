"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Loader,
  Receipt,
  FileText,
  Calculator,
  CheckCircle2,
} from "lucide-react";
import type { Request } from "../types";
import { toast } from "sonner";

const paymentSchema = z.object({
  baseValue: z.coerce.number().min(0, "El valor debe ser mínimo 0"),
  additionalAmount: z.coerce.number().min(0, "El valor debe ser mínimo 0"),
  discountAmount: z.coerce.number().min(0, "El valor debe ser mínimo 0"),
  observations: z.string().optional(),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

interface PaymentSummaryModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  selectedRequests: Request[];
  distributorId: string;
  distributorName: string;
  onSuccess: () => void;
}

export function PaymentSummaryModal({
  isOpen,
  onOpenChange,
  selectedRequests,
  distributorId,
  distributorName,
  onSuccess,
}: PaymentSummaryModalProps) {
  const createPayment = useMutation(api.payments.create);

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema) as any,
    defaultValues: {
      baseValue: 0,
      additionalAmount: 0,
      discountAmount: 0,
      observations: "",
    },
  });

  const baseValue = Number(form.watch("baseValue") || 0);
  const additionalAmount = Number(form.watch("additionalAmount") || 0);
  const discountAmount = Number(form.watch("discountAmount") || 0);
  const numRequests = selectedRequests.length;
  
  // Total is base + additional - discount
  const totalAmount = Math.max(0, (baseValue + additionalAmount) - discountAmount);

  // Reiniciar el formulario al abrir: el valor base lo define el administrador
  useEffect(() => {
    if (isOpen) {
      form.reset({
        baseValue: 0,
        additionalAmount: 0,
        discountAmount: 0,
        observations: "",
      });
    }
  }, [isOpen, selectedRequests, form]);

  const { isSubmitting, isValid } = form.formState;

  const getServiceTitle = (type: string | undefined) => {
    switch (type) {
      case "node--civil_registry_request":
        return "Solicitud Registro Civil";
      case "node--death_certificate_request":
        return "Partida de Defunción";
      case "node--marriage_certificate_request":
        return "Solicitud Partida Matrimonio";
      case "node--request_medication":
        return "Solicitud de Medicamentos";
      case "node--water_sample_fridge":
        return "Cert. Entrega Agua";
      case "node--property_certification":
        return "Cert. Propiedad";
      case "node--medical_bills":
        return "Solicitud Recibo Médico";
      case "node--property_unbundling_request":
        return "Desenglobe de predio";
      default:
        return "Solicitud";
    }
  };

  const handleConfirm = async (values: PaymentFormValues) => {
    try {
      await createPayment({
        title: `Pago de ${numRequests} solicitudes - ${distributorName}`,
        observations: values.observations || "",
        baseValue: values.baseValue,
        additionalAmount: values.additionalAmount,
        discountAmount: values.discountAmount,
        totalAmount: totalAmount,
        distributorId: distributorId as Id<"distributors">,
        requestIds: selectedRequests.map((r) => r.id as Id<"requests">),
        status: "Pagado",
      });

      toast.success("Pago realizado correctamente");
      onSuccess();
      onOpenChange(false);
      form.reset();
    } catch (error) {
      console.error("Error al confirmar el pago:", error);
      toast.error("Hubo un error al procesar el pago");
    }
  };

  const sectionHeader = (icon: any, title: string) => {
    const Icon = icon;
    return (
      <div className="flex items-center gap-2 pb-2 mb-4 border-b border-slate-200/80">
        <Icon className="size-4 text-sky-600" />
        <h3 className="text-slate-500 text-[11px] uppercase font-bold tracking-wider">
          {title}
        </h3>
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto p-0 border border-slate-200/80 bg-white text-slate-900">
        <DialogHeader className="p-6 border-b border-slate-200/80 bg-gradient-to-r from-sky-50/80 via-white to-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200/70">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-slate-900">
                Resumen de Pago
              </DialogTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                Revise las solicitudes y defina los valores para el pago del repartidor.
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-6">
          {/* SECTION 1: REQUESTS LIST */}
          <div className="space-y-3">
            {sectionHeader(FileText, "1. Solicitudes a Pagar")}
            <div className="surface-panel rounded-xl p-2 max-h-[200px] overflow-y-auto space-y-2">
              {selectedRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200/80 shadow-2xs"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-sky-700">
                      {request.applicationNumber} · {getServiceTitle(request.infoServiceType)}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Cliente: {request.applicant?.fullName || "Sin nombre"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 2: CALCULATION FORM */}
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(handleConfirm) as any}
              className="space-y-5"
            >
              <div className="space-y-4">
                {sectionHeader(Calculator, "2. Cálculo del Valor")}

                <div className="grid grid-cols-3 gap-3.5">
                  <FormField
                    control={form.control}
                    name="baseValue"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                          Valor Base ($)
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            placeholder="0.00"
                            className="h-10 font-medium text-sm"
                            {...field}
                          />
                        </FormControl>
                        <p className="mt-1 text-[10px] text-slate-500">
                          Valor a pagar al repartidor.
                        </p>
                        <FormMessage className="text-[10px] font-bold" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="additionalAmount"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                          Adicionales ($)
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="0.00"
                            className="h-10 font-medium text-sm text-emerald-700"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className="text-[10px] font-bold" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="discountAmount"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                          Descuentos ($)
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="0.00"
                            className="h-10 font-medium text-sm text-rose-700"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className="text-[10px] font-bold" />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex items-center gap-4 py-1">
                  <div className="space-y-1.5 flex-1">
                    <label className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                      Nº Solicitudes
                    </label>
                    <div className="h-10 px-3.5 surface-panel rounded-xl flex items-center text-sm font-bold text-slate-900 tabular-nums">
                      {numRequests}
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-sky-200 bg-sky-50 flex items-center justify-between">
                  <span className="text-xs font-bold text-sky-800 uppercase tracking-wider">
                    Total a pagar
                  </span>
                  <span className="text-xl font-bold text-slate-900 tabular-nums">
                    ${totalAmount.toLocaleString()}
                  </span>
                </div>

                <FormField
                  control={form.control}
                  name="observations"
                  render={({ field }) => (
                    <FormItem className="space-y-1.5">
                      <FormLabel className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                        Observaciones (Opcional)
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Ingrese notas adicionales sobre este pago..."
                          className="min-h-[80px] rounded-xl bg-white border-slate-200 resize-none text-sm"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-[10px] font-bold" />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-5 border-t border-slate-200/80">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="h-10 px-5"
                >
                  Cancelar
                </Button>
                <Button
                  disabled={!isValid || isSubmitting}
                  type="submit"
                  className="h-10 px-6"
                >
                  {isSubmitting ? (
                    <Loader className="size-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="size-4" />
                  )}
                  Confirmar Pago
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
