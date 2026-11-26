import { useState, useMemo } from "react";
import {
  Download,
  BarChart2,
  CheckCircle2,
  Clock,
  FileText,
  Search,
  Bike,
  Zap,
  Package as PackageIcon,
  Check,
  Eye,
  Edit,
  CreditCard,
  History,
  DollarSign,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useDistributorsQuery } from "@/features/distributors/hooks/distributors";
import { usePaymentsQuery } from "@/features/costs/hooks/use-payments";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { SidebarHeader } from "@/components/navigation/sidebar-header";
import { useCoverageAreasQuery } from "@/features/distributors/hooks/taxonomies";
import { type TaxonomyTerm } from "@/types/global";
import { useStatsQuery } from "../hooks/use-stats";
import { Skeleton } from "@/components/ui/skeleton";
import { Paginator } from "@/components/common/paginator";
import { RequestDetailViewModal } from "@/features/home/components/request-detail-view";
import { EditRequestModal } from "@/features/home/components/edit-request-modal";
import { 
  fetchCompleteRequests, 
  type CompleteRequest,
  useCompleteRequests
} from "@/features/home/utils/complete-request";
import { exportToExcel } from "@/utils/excel";
import { 
  assignDistributorToRequest, 
  updateRequest 
} from "@/features/home/utils/request";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useConvex } from "convex/react";
import { api } from "@convex/_generated/api";

const statusStyles: Record<string, string> = {
  "En análisis": "bg-amber-50 text-amber-700 border-amber-200",
  "En trámite": "bg-sky-50 text-sky-700 border-sky-200",
  EnProceso: "bg-sky-50 text-sky-700 border-sky-200",
  Finalizada: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Atendida: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Incompleta: "bg-rose-50 text-rose-700 border-rose-200",
  Rechazada: "bg-slate-100 text-slate-600 border-slate-200",
};

export function Reports() {
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    period: "Este Mes",
    service: "all",
    billing: "all",
    search: "",
    paymentStatus: "all",
  });

  const [distFilters, setDistFilters] = useState({
    page: 0,
    limit: 10,
    search: "",
    payment_status: "all",
  });

  const [paymentFilters, setPaymentFilters] = useState({
    page: 0,
    limit: 10,
  });

  const [selectedFullRequest, setSelectedFullRequest] = useState<CompleteRequest | null>(null);
  const [isLoadingFullRequest, setIsLoadingFullRequest] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const convex = useConvex();
  const queryClient = useQueryClient();
  const { data: statsData, isLoading: isLoadingStats } = useStatsQuery();

  const handleFetchFullRequest = async (requestId: string) => {
     setIsLoadingFullRequest(true);
     try {
       // Extraer el ID real si viene con prefijo (ej: "Solicitud #APP-001")
       const cleanId = requestId.includes("#") ? requestId.split("#").pop() || requestId : requestId;
       
       // Usar fetchCompleteRequests con filtro de número de solicitud
       const response = await fetchCompleteRequests({ requestNumber: cleanId });
       if (response.data && response.data.length > 0) {
         setSelectedFullRequest(response.data[0]);
       } else {
         toast.error("No se pudo encontrar el detalle de la solicitud");
       }
     } catch (error) {
       console.error("Error fetching full request:", error);
       toast.error("Error al cargar los detalles de la solicitud");
     } finally {
       setIsLoadingFullRequest(false);
     }
   };

  const handleAssignDistributor = async (distributorId: string) => {
    if (!selectedFullRequest) return;
    try {
      await assignDistributorToRequest(selectedFullRequest.id, distributorId);
      await handleFetchFullRequest(selectedFullRequest.field_application_number);
      queryClient.invalidateQueries({ queryKey: ["complete-requests"] });
      toast.success("Repartidor asignado correctamente");
    } catch (error) {
      console.error("Error assigning distributor:", error);
      toast.error("Error al asignar el repartidor");
    }
  };

  const handleUpdateRequest = async (requestId: string, data: any) => {
    try {
      await updateRequest(requestId, data);
      await handleFetchFullRequest(selectedFullRequest?.field_application_number || "");
      queryClient.invalidateQueries({ queryKey: ["complete-requests"] });
      toast.success("Solicitud actualizada correctamente");
    } catch (error) {
      console.error("Error updating request:", error);
      toast.error("Error al actualizar la solicitud");
    }
  };
  const { data: coverageAreas } = useCoverageAreasQuery();

  const reportFilters = useMemo(
    () => ({
      page: filters.page,
      limit: filters.limit,
      periodo: filters.period !== "all" ? filters.period : undefined,
      zonaId: filters.service !== "all" ? filters.service : undefined,
      isPrioritized: filters.billing === "priority" ? true : filters.billing === "normal" ? false : undefined,
      distributorPaymentStatus: filters.paymentStatus !== "all" ? filters.paymentStatus : undefined,
      search: filters.search || undefined,
    }),
    [filters]
  );

  const { data: reportsData, isLoading: isLoadingReports } =
    useCompleteRequests(reportFilters);

  // Filter requests to show only those with complete service info
  const filteredRequests = reportsData?.data || [];

  const distFiltersMemo = useMemo(
    () => ({
      page: distFilters.page + 1,
      limit: distFilters.limit,
      search: distFilters.search,
      paymentStatus:
        distFilters.payment_status !== "all"
          ? distFilters.payment_status
          : undefined,
    }),
    [
      distFilters.page,
      distFilters.limit,
      distFilters.search,
      distFilters.payment_status,
    ]
  );

  const { data: distributorsData, isLoading: isLoadingDistributors } =
    useDistributorsQuery(distFiltersMemo);

  const { data: paymentsData, isLoading: isLoadingPayments } = usePaymentsQuery({
    page: paymentFilters.page + 1,
    limit: paymentFilters.limit,
  });

  const paymentsList = useMemo(() => {
    if (Array.isArray(paymentsData)) return paymentsData;
    if (paymentsData && typeof paymentsData === 'object' && Array.isArray((paymentsData as any).data)) {
      return (paymentsData as any).data;
    }
    return [];
  }, [paymentsData]);

  const paymentsTotalPages = useMemo(() => {
    if (paymentsData && typeof paymentsData === 'object') {
      const total = (paymentsData as any).total ?? (paymentsData as any).count ?? (paymentsData as any).meta?.total ?? (paymentsData as any).meta?.count;
      if (typeof total === 'number') return Math.ceil(total / paymentFilters.limit);
      
      const lastPage = (paymentsData as any).lastPage ?? (paymentsData as any).totalPages ?? (paymentsData as any).meta?.lastPage ?? (paymentsData as any).meta?.totalPages;
      if (typeof lastPage === 'number') return lastPage;
    }
    return 0;
  }, [paymentsData, paymentFilters.limit]);

  const distTotalPages = useMemo(() => {
    if (distributorsData && typeof distributorsData === 'object') {
      const total = (distributorsData as any).total ?? (distributorsData as any).count ?? (distributorsData as any).meta?.total ?? (distributorsData as any).meta?.count;
      
      if (typeof total === 'number') {
        return Math.ceil(total / distFilters.limit);
      }

      const lastPage = (distributorsData as any).lastPage ?? (distributorsData as any).totalPages ?? (distributorsData as any).meta?.lastPage ?? (distributorsData as any).meta?.totalPages;
      if (typeof lastPage === 'number') return lastPage;
    }
    
    if (Array.isArray(distributorsData)) {
      return Math.ceil(distributorsData.length / distFilters.limit);
    }
    return 0;
  }, [distributorsData, distFilters.limit]);

  const distributorDeliveryStats = useMemo(() => {
    const stats: Record<string, number> = {};
    filteredRequests.forEach((req) => {
      if (req.requestStatus !== "Atendida" && req.requestStatus !== "Finalizada") return;
      const dId = req.distributor?.id;
      if (dId) {
        stats[dId] = (stats[dId] || 0) + 1;
      }
    });
    return stats;
  }, [filteredRequests]);

  const totalRequests = statsData?.totalRequests ?? 0;
  const successRequests = statsData?.requestsByStatus?.Atendida ?? 0;
  const inProgressRequests = statsData?.requestsByStatus?.EnProceso ?? 0;
  const finishedRequests = statsData?.requestsByStatus?.Finalizada ?? 0;
  const incompleteRequests = statsData?.requestsByStatus?.Incompleta ?? 0;

  const distributorsList = useMemo(() => {
    if (Array.isArray(distributorsData)) return distributorsData;
    if (distributorsData && typeof distributorsData === 'object') {
      const data = (distributorsData as any).data ?? (distributorsData as any).items ?? (distributorsData as any).distributors;
      if (Array.isArray(data)) return data;
    }
    return [];
  }, [distributorsData]);

  const statCards = [
    {
      title: "Total Solicitudes",
      value: totalRequests,
      description: "Acumulado total",
      icon: <BarChart2 className="h-5 w-5 text-sky-600" />,
      accent: "from-sky-500 via-sky-400 to-transparent",
      iconBg: "bg-sky-50 ring-1 ring-sky-200/80",
    },
    {
      title: "Atendidas",
      value: successRequests,
      description: "Recibidas por el sistema",
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
      accent: "from-emerald-500 via-emerald-400 to-transparent",
      iconBg: "bg-emerald-50 ring-1 ring-emerald-200/80",
    },
    {
      title: "En Proceso",
      value: inProgressRequests,
      description: "Actualmente en gestión",
      icon: <Clock className="h-5 w-5 text-amber-600" />,
      accent: "from-amber-500 via-amber-400 to-transparent",
      iconBg: "bg-amber-50 ring-1 ring-amber-200/80",
    },
    {
      title: "Finalizadas",
      value: finishedRequests,
      description: "Gestión terminada",
      icon: <CheckCircle2 className="h-5 w-5 text-indigo-600" />,
      accent: "from-indigo-500 via-indigo-400 to-transparent",
      iconBg: "bg-indigo-50 ring-1 ring-indigo-200/80",
    },
    {
      title: "Incompletas",
      value: incompleteRequests,
      description: "Solicitudes incompletas",
      icon: <FileText className="h-5 w-5 text-rose-600" />,
      accent: "from-rose-500 via-rose-400 to-transparent",
      iconBg: "bg-rose-50 ring-1 ring-rose-200/80",
    },
  ];

  const formatCurrency = (value: string | number) => {
    const numValue = typeof value === "string" ? parseFloat(value) : value;
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0,
    }).format(numValue || 0);
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat("es-CO").format(value || 0);
  };

  const getInitials = (name: string) => {
    if (!name) return "";
    const parts = name.split(" ");
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + (parts[parts.length - 1][0] || "")).toUpperCase();
  };

  const handleExportRequests = async () => {
    try {
      toast.loading("Generando reporte de solicitudes...", { id: "export-requests" });
      
      const args: any = {};
      if (reportFilters.periodo) args.periodo = reportFilters.periodo;
      if (reportFilters.zonaId) args.zonaId = reportFilters.zonaId as any;
      if (reportFilters.isPrioritized !== undefined) args.isPrioritized = reportFilters.isPrioritized;
      if (reportFilters.distributorPaymentStatus) {
        args.distributorPaymentStatus = reportFilters.distributorPaymentStatus;
      }
      if (reportFilters.search) args.search = reportFilters.search;

      let data = await convex.query(api.requests.list, args);

      // Client-side filtering for search (matches what is done in hook)
      if (args.search) {
        // convex query already handles search for applicationNumber
        // we might need additional filtering if hook does more?
        // convex/requests.ts list query handles applicationNumber search
      }

      // Map to CompleteRequest structure (simplified for export)
      const items = Array.isArray(data)
        ? data
        : (typeof data === "object" ? ((data as any).data || (data as any).page || []) : []);
      const exportData = items.map((req: any) => ({
        "ID Solicitud": req.applicationNumber || "",
        "Fecha Creación": new Date(req._creationTime).toLocaleDateString("es-CO"),
        "Título": req.title || "",
        "Servicio": req.service?.name || "N/A",
        "Estado": req.requestStatus,
        "Solicitante": req.applicant?.fullName || "N/A",
        "Documento Solicitante": req.applicant?.documentNumber || "N/A",
        "Repartidor Asignado": req.distributor?.title || "Sin asignar",
        "Valor Servicio": Number(req.serviceValue) || 0,
        "Valor Prioridad": Number(req.prioritizedValue) || 0,
        "Costo Logístico": Number(req.logisticsCosts) || 0,
        "Prioritaria": req.isPrioritized ? "Sí" : "No",
        "Liquidación Repartidor": req.distributorPaymentStatus || "N/A",
        "Pago Solicitante": req.paymentStatus || "N/A",
        "Observaciones": req.observations || "",
      }));

      exportToExcel(exportData, `Reporte_Solicitudes_${new Date().toISOString().split("T")[0]}`);
      toast.success("Reporte descargado correctamente", { id: "export-requests" });
    } catch (error) {
      console.error("Error exporting requests:", error);
      toast.error("Error al exportar el reporte", { id: "export-requests" });
    }
  };

  const handleExportDistributors = async () => {
    try {
      toast.loading("Generando reporte de repartidores...", { id: "export-distributors" });
      
      // Fetch all distributors
      let data = await convex.query(api.distributors.listAll, {
        search: distFilters.search, // This only filters by documentNumber in backend
      });

      // Apply client-side filters (matching useDistributorsQuery)
      if (distFilters.search) {
        const searchLower = distFilters.search.toLowerCase();
        data = data.filter((d: any) => 
          (d.title?.toLowerCase().includes(searchLower) || false) ||
          (d.documentNumber?.toLowerCase().includes(searchLower) || false)
        );
      }

      if (distFilters.payment_status && distFilters.payment_status !== "all") {
        data = data.filter((d: any) => d.paymentStatus === distFilters.payment_status);
      }

      const exportData = data.map((dist: any) => ({
        "Nombre": dist.title || "N/A",
        "Tipo Transporte": dist.transportationType?.name || "N/A",
        "Estado Liquidación": dist.paymentStatus || "Pagado",
        "Entregas Completadas": distributorDeliveryStats[dist._id] || 0,
        "Email": dist.email || "N/A",
        "Teléfono": dist.phoneNumber || "N/A",
      }));

      exportToExcel(exportData, `Reporte_Repartidores_${new Date().toISOString().split("T")[0]}`);
      toast.success("Reporte descargado correctamente", { id: "export-distributors" });
    } catch (error) {
      console.error("Error exporting distributors:", error);
      toast.error("Error al exportar el reporte", { id: "export-distributors" });
    }
  };

  return (
    <div className="flex flex-col h-full">
      <SidebarHeader
        title="Reportes y Analítica"
        subtitle="Gestión de facturación, métricas operativas y liquidación logística"
      />

      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        <div className="mx-auto max-w-[1440px] flex flex-col gap-6 pb-12">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {isLoadingStats
              ? Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="surface-kpi rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-24 bg-slate-200/80" />
                        <Skeleton className="h-8 w-14 bg-slate-200/80" />
                      </div>
                      <Skeleton className="h-10 w-10 rounded-xl bg-slate-200/80" />
                    </div>
                  </div>
                ))
              : statCards.map((stat, index) => (
                  <div
                    key={index}
                    className="group relative overflow-hidden rounded-2xl surface-kpi p-5 transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <div
                      aria-hidden
                      className={cn(
                        "absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r",
                        stat.accent
                      )}
                    />
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          {stat.title}
                        </p>
                        <h3 className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                          {formatNumber(stat.value)}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {stat.description}
                        </p>
                      </div>
                      <div
                        className={cn(
                          "p-2.5 rounded-xl transition-transform duration-200 group-hover:scale-105",
                          stat.iconBg
                        )}
                      >
                        {stat.icon}
                      </div>
                    </div>
                  </div>
                ))}
          </div>

          {/* Filters and Table Section */}
          <Card className="overflow-hidden py-0 gap-0">
            <CardContent className="p-0">
              {/* Filter Header */}
              <div className="px-6 py-4 border-b border-slate-200/80 bg-gradient-to-r from-sky-50/60 via-white to-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-200/80">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Gestión de solicitudes
                    </h3>
                    <p className="text-xs text-slate-500">
                      Filtra y exporta el detalle operativo y financiero
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="h-9 border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 rounded-xl font-semibold transition-all min-w-[170px]"
                  onClick={handleExportRequests}
                >
                  <Download className="mr-1.5 h-4 w-4" /> Exportar a Excel
                </Button>
              </div>

              {/* Filter Controls */}
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 ml-0.5">
                      Periodo
                    </label>
                    <Select
                      value={filters.period}
                      onValueChange={(v) =>
                        setFilters((f) => ({ ...f, period: v, page: 1 }))
                      }
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue placeholder="Seleccionar periodo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Hoy">Hoy</SelectItem>
                        <SelectItem value="Esta Semana">Esta Semana</SelectItem>
                        <SelectItem value="Este Mes">Este Mes</SelectItem>
                        <SelectItem value="Mes Pasado">Mes Pasado</SelectItem>
                        <SelectItem value="Todo el tiempo">Todo el tiempo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 ml-0.5">
                      Zona de Cobertura
                    </label>
                    <Select
                      value={filters.service}
                      onValueChange={(v) =>
                        setFilters((f) => ({ ...f, service: v, page: 1 }))
                      }
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue placeholder="Todas las zonas" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas las zonas</SelectItem>
                        {coverageAreas?.map((area: TaxonomyTerm) => (
                          <SelectItem key={area.id} value={area.id}>
                            {area.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 ml-0.5">
                      Facturación
                    </label>
                    <Select
                      value={filters.billing}
                      onValueChange={(v) =>
                        setFilters((f) => ({ ...f, billing: v, page: 1 }))
                      }
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue placeholder="Todo Precio" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todo Precio</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="priority">Prioritaria</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 ml-0.5">
                      Liquidación repartidor
                    </label>
                    <Select
                      value={filters.paymentStatus}
                      onValueChange={(v) =>
                        setFilters((f) => ({ ...f, paymentStatus: v, page: 1 }))
                      }
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue placeholder="Todos" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        <SelectItem value="Pendiente">Pendiente</SelectItem>
                        <SelectItem value="Pagado">Pagado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 ml-0.5">
                    Buscar solicitud
                  </label>
                  <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-sky-600 transition-colors" />
                    <Input
                      placeholder="Nombre solicitante, repartidor, título o radicado..."
                      className="h-10 pl-10"
                      value={filters.search}
                      onChange={(e) =>
                        setFilters((f) => ({
                          ...f,
                          search: e.target.value,
                          page: 1,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Results Table */}
              <div className="border-t border-slate-200/80">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="py-3.5 pl-6">ID</TableHead>
                      <TableHead className="py-3.5">Servicio</TableHead>
                      <TableHead className="py-3.5">Facturación</TableHead>
                      <TableHead className="py-3.5 text-center">
                        Liquidación repartidor
                      </TableHead>
                      <TableHead className="py-3.5 text-center">
                        Estado
                      </TableHead>
                      <TableHead className="py-3.5 text-center">
                        Acciones
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingReports
                      ? Array.from({ length: 5 }).map((_, i) => (
                          <TableRow key={i} className="hover:bg-transparent">
                            <TableCell className="pl-6 py-4">
                              <Skeleton className="h-5 w-16 bg-slate-200/80" />
                            </TableCell>
                            <TableCell>
                              <Skeleton className="h-4 w-32 bg-slate-200/80" />
                            </TableCell>
                            <TableCell>
                              <Skeleton className="h-4 w-20 bg-slate-200/80" />
                            </TableCell>
                            <TableCell>
                              <Skeleton className="h-4 w-20 mx-auto bg-slate-200/80" />
                            </TableCell>
                            <TableCell>
                              <Skeleton className="h-6 w-24 mx-auto rounded-full bg-slate-200/80" />
                            </TableCell>
                            <TableCell>
                              <Skeleton className="h-4 w-12 mx-auto bg-slate-200/80" />
                            </TableCell>
                          </TableRow>
                        ))
                      : filteredRequests.map((request) => (
                          <TableRow key={request.id}>
                            <TableCell className="pl-6 py-4">
                              <span className="inline-flex items-center rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 font-mono text-xs font-semibold text-sky-700">
                                {request.field_application_number}
                              </span>
                            </TableCell>
                            <TableCell className="text-slate-700 font-medium whitespace-nowrap overflow-hidden text-ellipsis max-w-[250px]">
                              {request.subservice?.name || request.title}
                            </TableCell>
                            <TableCell className="text-slate-900 font-semibold tabular-nums">
                              {formatCurrency(
                                (request.field_service_value || 0) +
                                  (request.field_prioritized_value || 0)
                              )}
                            </TableCell>
                            <TableCell className="text-center">
                              {request.distributorPaymentStatus?.name === "Pagado" ? (
                                <div className="inline-flex items-center justify-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-emerald-700 font-semibold text-[11px] uppercase">
                                  <Check className="h-3 w-3" />
                                  Pagado
                                </div>
                              ) : request.distributorPaymentStatus?.name === "Pendiente" ? (
                                <div className="inline-flex items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-rose-700 font-semibold text-[11px] uppercase">
                                  <div className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                                  Pendiente
                                </div>
                              ) : (
                                <span className="text-slate-400 font-medium text-xs uppercase">
                                  N/A
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge
                                variant="outline"
                                className={cn(
                                  "px-2.5 py-0.5 rounded-full font-semibold uppercase text-[10px] tracking-wider border",
                                  request.requestStatus
                                    ? statusStyles[request.requestStatus] ||
                                        "bg-slate-100 text-slate-700 border-slate-200"
                                    : "bg-slate-100 text-slate-600 border-slate-200"
                                )}
                              >
                                {request.requestStatus || "Sin estado"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-slate-500 hover:text-sky-700 hover:bg-sky-50"
                                  onClick={() => {
                                    setSelectedFullRequest(request);
                                    setIsDetailOpen(true);
                                  }}
                                  title="Ver detalle"
                                  disabled={isLoadingReports || isLoadingFullRequest}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-slate-500 hover:text-amber-700 hover:bg-amber-50"
                                  onClick={() => {
                                    setSelectedFullRequest(request);
                                    setIsEditOpen(true);
                                  }}
                                  title="Editar"
                                  disabled={isLoadingReports || isLoadingFullRequest}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                    {!isLoadingReports && filteredRequests.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="h-32 text-center text-slate-500 font-medium"
                        >
                          No se encontraron resultados para los filtros seleccionados
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {reportsData && reportsData.meta.totalPages && reportsData.meta.totalPages > 1 && (
                <div className="px-6 py-4 border-t border-slate-200/80 bg-slate-50/70">
                  <Paginator
                    currentPage={filters.page}
                    totalPages={reportsData.meta.totalPages}
                    onPageChange={(page) =>
                      setFilters((f) => ({ ...f, page: page }))
                    }
                    pageSize={filters.limit}
                    onPageSizeChange={(size) =>
                      setFilters((f) => ({ ...f, limit: size, page: 1 }))
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Distributor Management Card */}
          <Card className="overflow-hidden py-0 gap-0">
            <CardContent className="p-0">
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-200/80 bg-gradient-to-r from-indigo-50/60 via-white to-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/80">
                    <Bike className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Gestión de Repartidores
                    </h3>
                    <p className="text-xs text-slate-500">
                      Rendimiento de entregas y estado de liquidación
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="h-9 border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 rounded-xl font-semibold transition-all min-w-[170px]"
                  onClick={handleExportDistributors}
                >
                  <Download className="mr-1.5 h-4 w-4" /> Exportar a Excel
                </Button>
              </div>

              {/* Filters */}
              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 ml-0.5">
                    Liquidación pendiente
                  </label>
                  <Select
                    value={distFilters.payment_status}
                    onValueChange={(v) =>
                      setDistFilters((f) => ({
                        ...f,
                        payment_status: v,
                        page: 0,
                      }))
                    }
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Todas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      <SelectItem value="Pagado">Pagado</SelectItem>
                      <SelectItem value="Pendiente">Pendiente</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 ml-0.5">
                    Buscar Repartidor
                  </label>
                  <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-sky-600 transition-colors" />
                    <Input
                      placeholder="Nombre..."
                      className="h-10 pl-10"
                      value={distFilters.search}
                      onChange={(e) =>
                        setDistFilters((f) => ({
                          ...f,
                          search: e.target.value,
                          page: 0,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="border-t border-slate-200/80">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="py-3.5 pl-6">REPARTIDOR</TableHead>
                      <TableHead className="py-3.5 text-center">
                        ENTREGAS COMPLETADAS
                      </TableHead>
                      <TableHead className="py-3.5 text-center">
                        TIPO ENTREGA
                      </TableHead>
                      <TableHead className="py-3.5 text-center">
                        LIQUIDACIÓN
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingDistributors
                      ? Array.from({ length: 3 }).map((_, i) => (
                          <TableRow key={i}>
                            <TableCell className="pl-6 py-4">
                              <Skeleton className="h-9 w-40 rounded-lg bg-slate-200/80" />
                            </TableCell>
                            <TableCell>
                              <Skeleton className="h-4 w-12 mx-auto bg-slate-200/80" />
                            </TableCell>
                            <TableCell>
                              <Skeleton className="h-7 w-24 mx-auto rounded-full bg-slate-200/80" />
                            </TableCell>
                            <TableCell>
                              <Skeleton className="h-4 w-20 mx-auto bg-slate-200/80" />
                            </TableCell>
                          </TableRow>
                        ))
                      : distributorsList.map((item, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="pl-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-sky-100 to-blue-100 flex items-center justify-center text-[11px] font-semibold text-[#0A4A73] ring-1 ring-sky-200 uppercase">
                                  {getInitials(
                                    item.distributorName || item.title || item.name || "S/N"
                                  )}
                                </div>
                                <span className="font-semibold text-slate-900">
                                  {item.distributorName || item.title || item.name || "Sin nombre"}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-center font-bold text-slate-800 tabular-nums">
                              {distributorDeliveryStats[item.id] || 0}
                            </TableCell>
                            <TableCell className="text-center">
                              {(item.deliveryType || item.transportationType?.name) ===
                              "Prioritaria" ? (
                                <Badge className="bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold px-3 py-0.5 hover:bg-indigo-100">
                                  <Zap className="h-3 w-3 mr-1.5 fill-indigo-600" />
                                  Prioritaria
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="bg-slate-50 text-slate-700 border-slate-200 font-medium px-3 py-0.5"
                                >
                                  <PackageIcon className="h-3 w-3 mr-1.5 text-slate-400" />
                                  {item.deliveryType || item.transportationType?.name || "Normal"}
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="flex items-center justify-center gap-2">
                                {item.paymentStatus?.toLowerCase() === "pagado" ||
                                item.paymentStatus?.toLowerCase() === "paid" ? (
                                  <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-emerald-700 font-semibold text-[11px] uppercase">
                                    <Check className="h-3 w-3" />
                                    Pagado
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-rose-700 font-semibold text-[11px] uppercase">
                                    <div className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                                    Pendiente
                                  </div>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                    {!isLoadingDistributors && distributorsList.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="h-32 text-center text-slate-500 font-medium"
                        >
                          No se encontraron repartidores registrados
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {distTotalPages > 1 && (
                <div className="px-6 py-4 border-t border-slate-200/80 bg-slate-50/70">
                  <Paginator
                    currentPage={distFilters.page + 1}
                    totalPages={distTotalPages}
                    onPageChange={(page) =>
                      setDistFilters((f) => ({ ...f, page: page - 1 }))
                    }
                    pageSize={distFilters.limit}
                    onPageSizeChange={(size) =>
                      setDistFilters((f) => ({ ...f, limit: size, page: 0 }))
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Generated Payments Card */}
          <Card className="overflow-hidden py-0 gap-0">
            <CardContent className="p-0">
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-200/80 bg-gradient-to-r from-emerald-50/60 via-white to-white flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Pagos Generados (Módulo Costos)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Liquidaciones emitidas a repartidores
                    </p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1">
                  <History className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-xs font-semibold text-emerald-700">
                    Historial de Pagos
                  </span>
                </div>
              </div>

              {/* Table */}
              <div>
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="py-3.5 pl-6">
                        REPARTIDOR / TÍTULO
                      </TableHead>
                      <TableHead className="py-3.5 text-center">
                        VALOR BASE
                      </TableHead>
                      <TableHead className="py-3.5 text-center">
                        ADICIONALES
                      </TableHead>
                      <TableHead className="py-3.5 text-center">
                        DESCUENTOS
                      </TableHead>
                      <TableHead className="py-3.5 text-center">
                        TOTAL PAGADO
                      </TableHead>
                      <TableHead className="py-3.5 text-center">
                        FECHA
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingPayments
                      ? Array.from({ length: 3 }).map((_, i) => (
                          <TableRow key={i}>
                            <TableCell className="pl-6 py-4">
                              <Skeleton className="h-4 w-40 rounded-lg bg-slate-200/80" />
                            </TableCell>
                            <TableCell>
                              <Skeleton className="h-4 w-20 mx-auto bg-slate-200/80" />
                            </TableCell>
                            <TableCell>
                              <Skeleton className="h-4 w-20 mx-auto bg-slate-200/80" />
                            </TableCell>
                            <TableCell>
                              <Skeleton className="h-4 w-20 mx-auto bg-slate-200/80" />
                            </TableCell>
                            <TableCell>
                              <Skeleton className="h-6 w-24 mx-auto rounded-full bg-slate-200/80" />
                            </TableCell>
                            <TableCell>
                              <Skeleton className="h-4 w-24 mx-auto bg-slate-200/80" />
                            </TableCell>
                          </TableRow>
                        ))
                      : paymentsList.map((payment: any, idx: number) => (
                          <TableRow key={payment.id || idx}>
                            <TableCell className="pl-6 py-4">
                              <div className="flex flex-col">
                                <span className="font-semibold text-slate-900">
                                  {payment.title || "Pago sin título"}
                                </span>
                                {payment.distributor && (
                                  <span className="text-xs text-slate-500">
                                    {payment.distributor.title || payment.distributor.name}
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-center text-slate-700 font-medium tabular-nums">
                              {formatCurrency(payment.baseValue || 0)}
                            </TableCell>
                            <TableCell className="text-center text-sky-700 font-semibold tabular-nums">
                              + {formatCurrency(payment.additionalAmount || 0)}
                            </TableCell>
                            <TableCell className="text-center text-rose-600 font-semibold tabular-nums">
                              - {formatCurrency(payment.discountAmount || 0)}
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full font-bold text-xs tabular-nums border border-emerald-200">
                                <DollarSign className="h-3.5 w-3.5" />
                                {formatCurrency(payment.totalAmount || 0)}
                              </div>
                            </TableCell>
                            <TableCell className="text-center text-slate-500 text-xs font-medium tabular-nums">
                              {payment._creationTime
                                ? new Date(payment._creationTime).toLocaleDateString(
                                    "es-CO",
                                    {
                                      year: "numeric",
                                      month: "short",
                                      day: "numeric",
                                    }
                                  )
                                : "N/A"}
                            </TableCell>
                          </TableRow>
                        ))}
                    {!isLoadingPayments && paymentsList.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="h-32 text-center text-slate-500 font-medium"
                        >
                          No hay pagos generados recientemente
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {paymentsTotalPages > 1 && (
                <div className="px-6 py-4 border-t border-slate-200/80 bg-slate-50/70">
                  <Paginator
                    currentPage={paymentFilters.page + 1}
                    totalPages={paymentsTotalPages}
                    onPageChange={(page) =>
                      setPaymentFilters((f) => ({ ...f, page: page - 1 }))
                    }
                    pageSize={paymentFilters.limit}
                    onPageSizeChange={(size) =>
                      setPaymentFilters((f) => ({ ...f, limit: size, page: 0 }))
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modals */}
      <RequestDetailViewModal
        isOpen={isDetailOpen}
        onOpenChange={(open) => {
          setIsDetailOpen(open);
          if (!open) setSelectedFullRequest(null);
        }}
        request={selectedFullRequest}
        onAssignDistributor={handleAssignDistributor}
        onUpdateRequest={handleUpdateRequest}
      />
      <EditRequestModal
        isOpen={isEditOpen}
        onOpenChange={(open) => {
          setIsEditOpen(open);
          if (!open) setSelectedFullRequest(null);
        }}
        request={selectedFullRequest}
      />
    </div>
  );
}
