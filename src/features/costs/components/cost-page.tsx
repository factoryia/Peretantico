"use client";

import { useState, useMemo, useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilterSelect } from "@/components/common/filter-select";
import { TableSkeleton } from "@/components/common/skeletons/table-skeleton";
import { FinishedRequestsTable } from "./finished-requests-table";
import { PaymentSummaryModal } from "./payment-summary-modal";
import { PaymentHistoryTable } from "./payment-history-table";
import { useDistributorId } from "@/features/home/hooks/use-distributor-id";
import { useAuthStore } from "@/features/auth/stores/use-auth-store";
import type { Request } from "../types";
import {
  Calculator,
  Wallet,
  Filter,
  CheckCircle2,
} from "lucide-react";

/**
 * Página principal para la gestión de pagos a repartidores.
 * Permite filtrar solicitudes atendidas y finalizadas por repartidor y calcular el total a pagar.
 */
export default function CostManagementPage() {
  // --- Estados locales ---
  const { authUser } = useAuthStore();
  const { data: currentDistributorId } = useDistributorId();
  const isDistributor = authUser?.roles?.some((role) =>
    ["distributor", "Repartidor"].includes(role)
  );

  const [selectedDistributorId, setSelectedDistributorId] =
    useState<string>("");
  const [selectedRequests, setSelectedRequests] = useState<string[]>([]);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  // Efecto para auto-seleccionar si es repartidor
  useEffect(() => {
    if (isDistributor && currentDistributorId) {
      setSelectedDistributorId(currentDistributorId);
    }
  }, [isDistributor, currentDistributorId]);

  // --- Query de distribuidores ---
  const distributors = useQuery(api.distributors.listAll, {}) || [];
  const isLoadingDistributors = distributors === undefined;

  // --- Query de solicitudes pendientes de pago ---
  const rawFinishedRequests = useQuery(
    api.payments.getPendingRequestsByDistributor,
    selectedDistributorId
      ? { distributorId: selectedDistributorId as Id<"distributors"> }
      : "skip"
  );

  const selectedDistributorName = useMemo(() => {
    return (
      distributors.find((d) => d._id === selectedDistributorId)?.title || ""
    );
  }, [distributors, selectedDistributorId]);
  
  const finishedRequests: Request[] = useMemo(() => {
    if (!rawFinishedRequests) return [];

    return rawFinishedRequests.map((r) => ({
      id: r._id,
      title: r.title || "Sin título",
      created: new Date(r._creationTime).toISOString(),
      applicationNumber: r.applicationNumber,
      status: r.requestStatus,
      entryDate: new Date(r.entryDate).toISOString(),
      logisticsCosts: r.logisticsCosts || 0,
      serviceValue: r.serviceValue || 0,
      prioritizedValue: r.prioritizedValue || 0,
      applicant: {
        id: r.applicant?._id || "",
        fullName: r.applicant?.fullName || "Desconocido",
        documentNumber: r.applicant?.documentNumber,
        phoneNumber: r.applicant?.phoneNumber,
        email: r.applicant?.email,
      },
      category: { id: "", name: "" }, // Not used in table
      service: { id: r.service?._id || "", name: r.service?.name || "" },
      subservice: { id: "", name: "" }, // Not used in table
      distributor: { id: selectedDistributorId, title: selectedDistributorName }, // Populated from distributors list
      infoServiceType: r.service?.name, // Use service name as type for now
      serviceStatus: { id: r.requestStatus, name: r.requestStatus },
    }));
  }, [rawFinishedRequests, selectedDistributorId, selectedDistributorName]);

  const isLoadingRequests = rawFinishedRequests === undefined;

  // --- Query de historial de pagos ---
  const rawPaymentHistory = useQuery(
    api.payments.getPaymentsByDistributor,
    selectedDistributorId
      ? { distributorId: selectedDistributorId as Id<"distributors"> }
      : "skip"
  );

  const paymentHistory = useMemo(() => {
     if (!rawPaymentHistory) return [];
     return rawPaymentHistory.map((p) => ({
       id: p._id,
       createdAt: new Date(p._creationTime).toISOString(),
       updatedAt: new Date(p._creationTime).toISOString(), // Fallback since Convex doesn't track updates automatically in metadata
       title: p.title,
       observations: p.observations || undefined,
       totalAmount: p.totalAmount || 0,
       status: p.status || "Completed",
       baseValue: p.baseValue || 0,
       additionalAmount: p.additionalAmount || 0,
       discountAmount: p.discountAmount || 0,
       distributorId: p.distributorId,
     }));
   }, [rawPaymentHistory]);

  const isLoadingHistory = rawPaymentHistory === undefined;

  // const createPaymentMutation = useMutation(api.payments.create);

  // --- Opciones para el select de repartidores ---
  const distributorOptions = useMemo(() => {
    return distributors.map((d) => ({
      id: d._id,
      name: d.title,
    }));
  }, [distributors]);

  const handleDistributorChange = (id: string) => {
    setSelectedDistributorId(id);
    setSelectedRequests([]);
  };

  const selectedRequestsData = useMemo(() => {
    return finishedRequests.filter((r) => selectedRequests.includes(r.id));
  }, [finishedRequests, selectedRequests]);

  const handleCalculatePayment = () => {
    setIsPaymentModalOpen(true);
  };

  const handlePaymentSuccess = async () => {
    setSelectedRequests([]);
    // Convex automatically updates queries
  };

  return (
    <div className="space-y-6 max-w-[1320px] mx-auto pb-16">
      {/* --- Filtros (Compacto) --- */}
      {!isDistributor && (
        <section className="surface-card rounded-2xl overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 bg-gradient-to-r from-sky-50/70 via-white to-white">
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200/70">
                <Filter className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Filtrar solicitudes completadas
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Solo aparecen entregas completadas por el repartidor pendientes de liquidación
                </p>
              </div>
            </div>
            <div className="w-full md:w-80 shrink-0">
              <FilterSelect
                placeholder={
                  isLoadingDistributors
                    ? "Cargando repartidores..."
                    : "Seleccione un repartidor..."
                }
                options={distributorOptions}
                value={selectedDistributorId}
                onValueChange={handleDistributorChange}
                disabled={isLoadingDistributors}
                className="w-full h-10"
              />
            </div>
          </div>
        </section>
      )}

      {/* --- Contenido Principal --- */}
      {!selectedDistributorId ? (
        <div className="surface-card rounded-2xl border-dashed flex flex-col items-center justify-center py-20 px-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-50 ring-1 ring-sky-200/70 mb-5 shadow-xs">
            <Wallet className="h-8 w-8 text-sky-600" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 text-center">
            Gestión de Pagos
          </h2>
          <p className="text-slate-500 text-center mt-1.5 max-w-md text-sm leading-relaxed">
            {isDistributor
              ? "Cargando tus solicitudes pendientes de pago..."
              : "Seleccione un repartidor en el filtro superior para ver las solicitudes pendientes de pago y proceder con la liquidación de servicios."}
          </p>
        </div>
      ) : (
        <Card className="overflow-hidden py-0 gap-0">
          <CardHeader className="border-b border-slate-200/80 bg-gradient-to-r from-sky-50/80 via-white to-white p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200/70">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-lg font-semibold tracking-tight text-slate-900">
                    {isDistributor ? "Mis Pagos Pendientes" : "Gestión de Pagos"}
                  </h1>
                  <p className="text-xs font-medium text-sky-700 mt-0.5">
                    {isDistributor
                      ? "Visualiza tus servicios completados pendientes de pago"
                      : `Liquidación de servicios · ${selectedDistributorName}`}
                  </p>
                </div>
              </div>
              <Badge
                variant="outline"
                className="w-fit px-3 py-1 bg-sky-50 text-sky-700 border-sky-200 font-semibold text-xs rounded-full"
              >
                {finishedRequests.length} Solicitudes Pendientes
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoadingRequests ? (
              <div className="p-8">
                <TableSkeleton />
              </div>
            ) : (
              <div className="p-6 space-y-6">
                <FinishedRequestsTable
                  requests={finishedRequests}
                  selectedIds={selectedRequests}
                  onSelectionChange={setSelectedRequests}
                  disabled={isDistributor}
                />

                {/* --- Acciones de Pago --- */}
                {selectedRequests.length > 0 && !isDistributor && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-50 via-blue-50/70 to-indigo-50/60 shadow-xs">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sky-700 ring-1 ring-sky-200">
                        <Calculator className="h-5 w-5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sky-700 font-bold uppercase text-[11px] tracking-wider">
                          Resumen de Selección
                        </span>
                        <span className="text-slate-900 text-sm font-semibold">
                          {selectedRequests.length}{" "}
                          {selectedRequests.length === 1
                            ? "solicitud seleccionada"
                            : "solicitudes seleccionadas"}
                        </span>
                      </div>
                    </div>
                    <Button
                      onClick={handleCalculatePayment}
                      className="h-11 px-6 rounded-xl font-semibold"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Liquidar Servicios
                    </Button>
                  </div>
                )}

                {/* --- Historial de Pagos (Abajo) --- */}
                <div className="pt-6 border-t border-slate-200/80">
                  {isLoadingHistory ? (
                    <div className="p-4 space-y-4">
                      <div className="h-6 w-48 bg-slate-200 animate-pulse rounded" />
                      <TableSkeleton />
                    </div>
                  ) : (
                    <PaymentHistoryTable payments={paymentHistory} />
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* --- Modal de Resumen de Pago --- */}
      <PaymentSummaryModal
        isOpen={isPaymentModalOpen}
        onOpenChange={setIsPaymentModalOpen}
        selectedRequests={selectedRequestsData}
        distributorId={selectedDistributorId}
        distributorName={selectedDistributorName}
        onSuccess={handlePaymentSuccess}
      />
    </div>
  );
}
