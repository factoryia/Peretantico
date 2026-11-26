import { Plus, Users, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useTransition } from "react";
import { SidebarHeader } from "@/components/navigation/sidebar-header";
import { useDistributorsQuery } from "../hooks/distributors";
import {
  useCoverageAreasQuery,
  useDocumentTypesQuery,
  useTransportationTypesQuery,
} from "../hooks/taxonomies";
import { DistributorTable } from "../components/distributor-table";
import { DistributorDetailDialog } from "../components/distributor-detail-dialog";
import type { Distributor } from "../types/distributors";
import { DistributorDialog } from "../components/distributor-dialog";
import { AlertModal } from "@/components/common/alert-modal";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { DISTRIBUTORS_QUERY_KEY } from "../constants/query-keys";
import type { AxiosError } from "axios";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { CustomerTableSkeleton } from "@/features/client/components/skeletons/customer-skeleton";
import { Paginator } from "@/components/common/paginator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface DistributorFilters {
  coverageAreaId: string;
  status: string;
  fullName: string;
  paymentStatus: string;
  documentNumber: string;
  transportationTypeId: string;
  documentType: string;
  page: number;
  limit: number;
}

const STATUS_OPTIONS = [
  { name: "Todos los estados", id: "all" },
  { name: "Disponible", id: "true" },
  { name: "No disponible", id: "false" },
];

export function Distributors() {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const deleteDistributorMutation = useMutation(api.distributors.remove);

  const [distributorId, setDistributorId] = useState("");
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [selectedDistributor, setSelectedDistributor] =
    useState<Distributor | null>(null);

  const [filters, setFilters] = useState<DistributorFilters>({
    coverageAreaId: "all",
    status: "all",
    fullName: "",
    paymentStatus: "all",
    documentNumber: "",
    transportationTypeId: "all",
    documentType: "all",
    page: 1,
    limit: 20,
  });

  const updateFilters = (newFilters: Partial<DistributorFilters>) => {
    setFilters((prev) => ({
      ...prev,
      ...newFilters,
      page: newFilters.page !== undefined ? newFilters.page : 1,
    }));
  };

  const clearFilters = () => {
    setFilters({
      coverageAreaId: "all",
      status: "all",
      fullName: "",
      paymentStatus: "all",
      documentNumber: "",
      transportationTypeId: "all",
      documentType: "all",
      page: 1,
      limit: 20,
    });
  };

  const { data: coverageAreaOptions = [] } = useCoverageAreasQuery();
  const { data: documentTypesOptions = [] } = useDocumentTypesQuery();
  const { data: transportationTypes = [] } = useTransportationTypesQuery();

  const { data, isLoading: isLoadingDistributors } = useDistributorsQuery({
    coverageAreaId:
      filters.coverageAreaId !== "all" ? filters.coverageAreaId : undefined,
    status: filters.status !== "all" ? filters.status === "true" : undefined,
    fullName: filters.fullName || undefined,
    paymentStatus: filters.paymentStatus !== "all" ? filters.paymentStatus : undefined,
    documentNumber: filters.documentNumber || undefined,
    transportationTypeId:
      filters.transportationTypeId !== "all"
        ? filters.transportationTypeId
        : undefined,
    documentType:
      filters.documentType !== "all" ? filters.documentType : undefined,
    page: filters.page,
    limit: filters.limit,
  });

  const handleViewDetail = (distributor: Distributor) => {
    setSelectedDistributor(distributor);
    setIsDetailDialogOpen(true);
  };

  const handleDelete = () => {
    startTransition(async () => {
      try {
        await deleteDistributorMutation({ id: distributorId as Id<"distributors"> });
        toast.success("Distribuidor eliminado");
        await queryClient.invalidateQueries({
          queryKey: [DISTRIBUTORS_QUERY_KEY],
          exact: false,
        });
      } catch (error) {
        const err = error as AxiosError<{ message: string }>;
        toast.error(err.response?.data?.message ?? "Error al eliminar");
      } finally {
        setDistributorId("");
        setIsAlertOpen(false);
      }
    });
  };

  const hasActiveFilters =
    Boolean(filters.fullName) ||
    Boolean(filters.documentNumber) ||
    filters.coverageAreaId !== "all" ||
    filters.status !== "all" ||
    filters.paymentStatus !== "all" ||
    filters.transportationTypeId !== "all" ||
    filters.documentType !== "all";

  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 1;

  return (
    <>
      <AlertModal
        description="Esta acción no se puede deshacer. Se eliminará permanentemente el distribuidor seleccionado."
        isSubmitting={isPending}
        open={isAlertOpen}
        onSubmit={handleDelete}
        onOpenChange={(open) => {
          setDistributorId("");
          setIsAlertOpen(open);
        }}
      />

      <div className="flex h-dvh flex-col">
        <SidebarHeader
          title="Repartidores"
          subtitle="Administra tu flota de entrega, zonas de cobertura y disponibilidad"
        />
        <div className="flex-1 overflow-y-auto ambient-canvas pb-20">
          <div className="mx-auto max-w-[1440px] space-y-6 p-4 md:p-6">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-800 shadow-xs">
              <p className="font-semibold text-amber-900">¿Dónde suben las fotos los repartidores?</p>
              <p className="mt-1 text-xs text-amber-800/90 leading-relaxed">
                Las fotos de radicado y evidencia se cargan en <strong className="text-amber-950">Mis entregas</strong>, dentro de cada solicitud asignada.
              </p>
            </div>

            <section className="surface-card rounded-2xl overflow-hidden">
              <div className="flex flex-col gap-4 border-b border-slate-200/80 bg-gradient-to-r from-sky-50/70 via-white to-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200/70">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-base font-semibold tracking-tight text-slate-900">
                        Flota de Repartidores
                      </h2>
                      {!isLoadingDistributors && (
                        <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-sky-700">
                          {totalCount}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isLoadingDistributors
                        ? "Cargando repartidores..."
                        : `${totalCount} repartidor${totalCount === 1 ? "" : "es"} registrado${totalCount === 1 ? "" : "s"}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  {hasActiveFilters ? (
                    <Button variant="outline" size="sm" className="h-9" onClick={clearFilters}>
                      <X className="h-3.5 w-3.5" />
                      Limpiar
                    </Button>
                  ) : null}
                  <Button
                    onClick={() => {
                      setSelectedDistributor(null);
                      setIsDialogOpen(true);
                    }}
                    size="sm"
                    className="h-9 w-full sm:w-auto px-4"
                  >
                    <Plus className="h-4 w-4" />
                    Nuevo repartidor
                  </Button>
                </div>
              </div>

              <div className="p-5">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="relative group">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-sky-600 transition-colors" />
                    <Input
                      placeholder="Buscar por nombre"
                      value={filters.fullName}
                      onChange={(event) => updateFilters({ fullName: event.target.value })}
                      className="h-10 pl-9"
                    />
                  </div>
                  <Input
                    placeholder="Número de documento"
                    value={filters.documentNumber}
                    onChange={(event) => updateFilters({ documentNumber: event.target.value })}
                    className="h-10"
                  />
                  <Select
                    value={filters.coverageAreaId}
                    onValueChange={(value) => updateFilters({ coverageAreaId: value })}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Cobertura" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las zonas</SelectItem>
                      {coverageAreaOptions.map((area) => (
                        <SelectItem key={area.id} value={area.id}>
                          {area.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select
                    value={filters.transportationTypeId}
                    onValueChange={(value) => updateFilters({ transportationTypeId: value })}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Transporte" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los transportes</SelectItem>
                      {transportationTypes.map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                          {type.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select
                    value={filters.documentType}
                    onValueChange={(value) => updateFilters({ documentType: value })}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Tipo de documento" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los documentos</SelectItem>
                      {documentTypesOptions.map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                          {type.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select
                    value={filters.paymentStatus}
                    onValueChange={(value) => updateFilters({ paymentStatus: value })}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Estado de pago" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los pagos</SelectItem>
                      <SelectItem value="Pendiente">Pendiente</SelectItem>
                      <SelectItem value="Pagado">Pagado</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select
                    value={filters.status}
                    onValueChange={(value) => updateFilters({ status: value })}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Disponibilidad" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((status) => (
                        <SelectItem key={status.id} value={status.id}>
                          {status.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </section>

            {isLoadingDistributors ? (
              <CustomerTableSkeleton />
            ) : data?.distributors && data.distributors.length > 0 ? (
              <div className="space-y-4">
                <DistributorTable
                  distributors={data.distributors}
                  onView={handleViewDetail}
                  onEdit={(distributor) => {
                    setSelectedDistributor(distributor);
                    setIsDialogOpen(true);
                  }}
                  onDelete={(distributor) => {
                    setDistributorId(distributor.id);
                    setIsAlertOpen(true);
                  }}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    Mostrando {(filters.page - 1) * filters.limit + 1}–
                    {Math.min(filters.page * filters.limit, totalCount)} de {totalCount}{" "}
                    repartidor{totalCount === 1 ? "" : "es"}
                  </span>
                </div>
                <Paginator
                  currentPage={filters.page}
                  totalPages={totalPages}
                  onPageChange={(page) => updateFilters({ page })}
                  pageSize={filters.limit}
                  onPageSizeChange={(limit) => updateFilters({ limit, page: 1 })}
                />
              </div>
            ) : (
              <div className="surface-card rounded-2xl border-dashed py-16 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 ring-1 ring-sky-200/70">
                  <Users className="h-5 w-5 text-sky-600" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900">No se encontraron repartidores</h3>
                <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">
                  {hasActiveFilters
                    ? "Ningún repartidor coincide con los filtros actuales."
                    : "Aún no hay repartidores registrados."}
                </p>
                {hasActiveFilters ? (
                  <Button variant="link" onClick={clearFilters} className="mt-2">
                    Limpiar filtros
                  </Button>
                ) : (
                  <Button onClick={() => setIsDialogOpen(true)} size="sm" className="mt-4">
                    <Plus className="h-4 w-4" />
                    Nuevo repartidor
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <DistributorDetailDialog
        open={isDetailDialogOpen}
        onOpenChange={(open) => {
          setIsDetailDialogOpen(open);
          if (!open) setSelectedDistributor(null);
        }}
        distributor={selectedDistributor}
      />

      <DistributorDialog
        coverageAreas={coverageAreaOptions}
        documentTypes={documentTypesOptions}
        transportationTypes={transportationTypes}
        open={isDialogOpen}
        onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open && selectedDistributor) setSelectedDistributor(null);
        }}
        distributor={selectedDistributor}
      />
    </>
  );
}
