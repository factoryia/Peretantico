"use client";

import { useState, useCallback } from "react";
import { SidebarHeader } from "@/components/navigation/sidebar-header";
import { FiltersSection } from "../components/filters-section";
import { RequestsTable } from "../components/requests-table";
import { NewRequestModal } from "../components/new-request-modal";
import type { RequestFilters } from "../types/request";
import { useAuthStore } from "@/features/auth/stores/use-auth-store";
import { DistributorDashboard } from "../components/distributor-dashboard";
import { useStatsQuery } from "@/features/reports/hooks/use-stats";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export function Home() {
  const { authUser } = useAuthStore();

  const isAdmin = authUser?.roles?.some((role) =>
    ["admin", "administrador", "superadmin"].includes(role.toLowerCase())
  );

  const isDistributor = authUser?.roles?.some((role) =>
    ["distributor", "repartidor"].includes(role.toLowerCase())
  );

  const [filters, setFilters] = useState<RequestFilters>({});
  const [isNewRequestModalOpen, setIsNewRequestModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const { data: statsData, isLoading: isLoadingStats } = useStatsQuery();

  const handleNewRequest = useCallback(() => {
    setIsNewRequestModalOpen(true);
  }, []);

  const handleNewRequestSuccess = useCallback(() => {
    setIsNewRequestModalOpen(false);
    setRefreshKey((prev) => prev + 1);
  }, []);

  const handleFiltersChange = useCallback((newFilters: RequestFilters) => {
    setFilters(newFilters);
    setRefreshKey((prev) => prev + 1);
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  // Priorizar vista de admin si tiene ambos roles
  if (isDistributor && !isAdmin) {
    return <DistributorDashboard />;
  }

  const totalRequests = statsData?.totalRequests ?? 0;
  const inProgress = statsData?.requestsByStatus?.EnProceso ?? 0;
  const completed =
    (statsData?.requestsByStatus?.Finalizada ?? 0) +
    (statsData?.requestsByStatus?.Atendida ?? 0);
  const incomplete = statsData?.requestsByStatus?.Incompleta ?? 0;

  const kpis = [
    {
      label: "Total Solicitudes",
      value: totalRequests,
      hint: "Histórico general",
      statusValue: "all",
      icon: ClipboardList,
      accent: "from-sky-500 via-sky-400 to-transparent",
      iconBox: "bg-sky-50 text-sky-600 ring-sky-200/80",
    },
    {
      label: "En Proceso",
      value: inProgress,
      hint: "En gestión activa",
      statusValue: "EnProceso",
      icon: Clock,
      accent: "from-amber-500 via-amber-400 to-transparent",
      iconBox: "bg-amber-50 text-amber-600 ring-amber-200/80",
    },
    {
      label: "Completadas",
      value: completed,
      hint: "Atendidas y finalizadas",
      statusValue: "Finalizada",
      icon: CheckCircle2,
      accent: "from-emerald-500 via-emerald-400 to-transparent",
      iconBox: "bg-emerald-50 text-emerald-600 ring-emerald-200/80",
    },
    {
      label: "Incompletas",
      value: incomplete,
      hint: "Requieren atención",
      statusValue: "Incompleta",
      icon: AlertTriangle,
      accent: "from-rose-500 via-rose-400 to-transparent",
      iconBox: "bg-rose-50 text-rose-600 ring-rose-200/80",
    },
  ];

  return (
    <div className="h-full flex flex-col">
      <SidebarHeader
        title="Gestión de solicitudes"
        subtitle="Monitorea, asigna y haz seguimiento a cada trámite en tiempo real"
      />
      <div className="flex-1 overflow-auto p-4 md:p-6">
        <div className="mx-auto max-w-[1440px] space-y-6 pb-8">
          {/* Quick KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              const isSelected =
                (filters.status || "all") === kpi.statusValue &&
                kpi.statusValue !== "all";
              return (
                <button
                  key={kpi.label}
                  type="button"
                  onClick={() =>
                    handleFiltersChange({
                      ...filters,
                      status:
                        filters.status === kpi.statusValue
                          ? "all"
                          : kpi.statusValue,
                    })
                  }
                  className={cn(
                    "group relative overflow-hidden rounded-2xl surface-kpi p-5 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer",
                    isSelected && "ring-2 ring-sky-500/40 border-sky-400"
                  )}
                >
                  <div
                    aria-hidden
                    className={cn(
                      "absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r",
                      kpi.accent
                    )}
                  />
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {kpi.label}
                      </p>
                      {isLoadingStats ? (
                        <Skeleton className="h-8 w-16 bg-slate-200/70" />
                      ) : (
                        <p className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                          {new Intl.NumberFormat("es-CO").format(kpi.value)}
                        </p>
                      )}
                      <p className="text-xs text-slate-500">{kpi.hint}</p>
                    </div>
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-200 group-hover:scale-105",
                        kpi.iconBox
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <FiltersSection
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onNewRequest={handleNewRequest}
          />

          <RequestsTable
            key={refreshKey}
            filters={filters}
            onRefresh={handleRefresh}
            onCreateNew={handleNewRequest}
          />
        </div>
      </div>

      {/* Modal de nueva solicitud */}
      <NewRequestModal
        isOpen={isNewRequestModalOpen}
        onOpenChange={setIsNewRequestModalOpen}
        onSuccess={handleNewRequestSuccess}
      />
    </div>
  );
}
