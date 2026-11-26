import { useState } from "react";
import { useDistributorId } from "../hooks/use-distributor-id";
import {
  useCompleteRequests,
  type CompleteRequest,
} from "../utils/complete-request";
import { DistributorRequestCard } from "./distributor-request-card";
import { SidebarHeader } from "@/components/navigation/sidebar-header";
import { DistributorDashboardSkeleton } from "./skeletons/distributor-request-card-skeleton";
import { EmptyState } from "./empty-state";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DistributorDeliveryDetailModal } from "./distributor-delivery-detail-modal";

export function DistributorDashboard() {
  const {
    data: distributorId,
    isLoading: isLoadingId,
    error: errorId,
  } = useDistributorId();

  const [selectedRequest, setSelectedRequest] =
    useState<CompleteRequest | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const {
    data: requestsData,
    isLoading: isLoadingRequests,
    error: errorRequests,
    refetch,
    isFetching,
  } = useCompleteRequests({
    assignedDistributor: distributorId || "none",
  });

  const isLoading = isLoadingId || isLoadingRequests;
  const error = errorId || errorRequests;

  const handleManageDelivery = (request: CompleteRequest) => {
    setSelectedRequest(request);
    setIsDetailOpen(true);
  };

  if (error) {
    return (
      <div className="flex h-full flex-col">
        <SidebarHeader title="Mis Entregas" />
        <div className="flex flex-col items-center justify-center space-y-4 p-8">
          <AlertCircle className="h-12 w-12 text-red-500" />
          <h2 className="text-xl font-bold">Error al cargar tus entregas</h2>
          <p className="text-muted-foreground">{(error as Error).message}</p>
          <Button onClick={() => refetch()} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" /> Reintentar
          </Button>
        </div>
      </div>
    );
  }

  const requests = (requestsData?.data || []).filter((request) => {
    const status = request.requestStatus ?? "EnProceso";
    return status !== "Atendida" && status !== "Finalizada";
  });

  return (
    <div className="flex h-full flex-col">
      <SidebarHeader title="Mis Entregas" />

      <div className="flex-1 overflow-auto p-4 md:p-6">
        <div className="mx-auto max-w-4xl space-y-6 pb-8">
          <div className="surface-card rounded-2xl p-5 flex items-center justify-between gap-4 max-sm:flex-col max-sm:text-center">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-0.5 text-[11px] font-semibold text-sky-700">
                Ruta activa
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Mis entregas pendientes
              </h2>
              <p className="text-sm text-slate-500">
                {requests.length > 0
                  ? `${requests.length} ${requests.length === 1 ? "solicitud pendiente" : "solicitudes pendientes"} por gestionar`
                  : "Sin solicitudes pendientes por gestionar"}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching || isLoading}
              className="h-9 border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 hover:text-sky-800"
            >
              <RefreshCw
                className={`mr-1.5 h-4 w-4 ${
                  isFetching || isLoading ? "animate-spin" : ""
                }`}
              />
              Actualizar
            </Button>
          </div>

          {isLoading ? (
            <DistributorDashboardSkeleton />
          ) : requests.length === 0 ? (
            <div className="mt-12">
              <EmptyState
                title="No tienes entregas pendientes"
                description="Cuando el administrador te asigne solicitudes, aparecerán aquí como tarjetas resumen. Haz clic en Gestionar entrega para completar cada visita."
                onRefresh={refetch}
              />
            </div>
          ) : (
            <div className="space-y-4">
              {requests.map((request) => (
                <DistributorRequestCard
                  key={request.id}
                  request={request}
                  onManage={handleManageDelivery}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <DistributorDeliveryDetailModal
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        request={selectedRequest}
        onSuccess={() => refetch()}
      />
    </div>
  );
}
