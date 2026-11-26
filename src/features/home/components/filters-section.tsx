"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Plus, Search, SlidersHorizontal } from "lucide-react";
import type { RequestFilters } from "../types/request";
import {
  useServicesQuery,
  useDistributorsQuery,
} from "../hooks/use-request-query";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FiltersSectionProps {
  filters: RequestFilters;
  onFiltersChange: (filters: RequestFilters) => void;
  onNewRequest: () => void;
}

export function FiltersSection({
  filters,
  onFiltersChange,
  onNewRequest,
}: FiltersSectionProps) {
  const { data: servicesData, isLoading: isLoadingServices } =
    useServicesQuery();
  const { data: distributorsData, isLoading: isLoadingDistributors } =
    useDistributorsQuery();

  const handleFilterChange = (key: string, value: string) => {
    const newFilters = { ...filters, [key]: value };
    onFiltersChange(newFilters);
  };

  const clearFilters = () => {
    const emptyFilters: RequestFilters = {
      status: "all",
      subservice: "all",
      assignedDistributor: "all",
      requestNumber: "",
      applicantName: "",
    };
    onFiltersChange(emptyFilters);
  };

  const hasActiveFilters = Object.values(filters).some(
    (value) => value !== "" && value !== "all"
  );

  return (
    <section className="surface-card rounded-2xl overflow-hidden">
      {/* Toolbar header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200/80 px-5 py-4 bg-gradient-to-r from-sky-50/60 via-white to-white">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-200/80">
            <SlidersHorizontal className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 tracking-tight">
              Filtros de búsqueda
            </h2>
            <p className="text-xs text-slate-500">
              Refina las solicitudes por estado, servicio, repartidor o radicado
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {hasActiveFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={clearFilters}
              className="h-9 w-full sm:w-auto"
            >
              <X className="h-4 w-4" />
              Limpiar
            </Button>
          )}
          <Button
            onClick={onNewRequest}
            size="sm"
            className="h-9 w-full sm:w-auto px-4"
          >
            <Plus className="h-4 w-4" />
            Nueva Solicitud
          </Button>
        </div>
      </div>

      {/* Filter fields grid */}
      <div className="p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {/* Estado de la solicitud */}
          <div className="space-y-1.5">
            <Label
              htmlFor="status"
              className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider"
            >
              Estado
            </Label>
            <Select
              value={filters.status || "all"}
              onValueChange={(value) => handleFilterChange("status", value)}
            >
              <SelectTrigger id="status" className="h-10">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="EnProceso">En proceso</SelectItem>
                <SelectItem value="Atendida">Atendida</SelectItem>
                <SelectItem value="Finalizada">Finalizada</SelectItem>
                <SelectItem value="Incompleta">Incompleta</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Servicio */}
          <div className="space-y-1.5">
            <Label
              htmlFor="subservice"
              className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider"
            >
              Servicio
            </Label>
            <Select
              value={filters.subservice || "all"}
              onValueChange={(value) => handleFilterChange("subservice", value)}
              disabled={isLoadingServices}
            >
              <SelectTrigger id="subservice" className="h-10">
                <SelectValue placeholder="Servicio" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {isLoadingServices ? "Cargando..." : "Todos"}
                </SelectItem>
                {servicesData?.services?.map((service: any) => (
                  <SelectItem key={service.id} value={service.id}>
                    {service.name || "Sin nombre"}
                  </SelectItem>
                )) || []}
              </SelectContent>
            </Select>
          </div>

          {/* Repartidor asignado */}
          <div className="space-y-1.5">
            <Label
              htmlFor="assignedDistributor"
              className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider"
            >
              Repartidor
            </Label>
            <Select
              value={filters.assignedDistributor || "all"}
              onValueChange={(value) =>
                handleFilterChange("assignedDistributor", value)
              }
              disabled={isLoadingDistributors}
            >
              <SelectTrigger id="assignedDistributor" className="h-10">
                <SelectValue placeholder="Repartidor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {isLoadingDistributors ? "Cargando..." : "Todos"}
                </SelectItem>
                {(Array.isArray(distributorsData)
                  ? (distributorsData as any[])
                  : []
                ).map((distributor: any) => (
                  <SelectItem key={distributor.id} value={distributor.id}>
                    {distributor.title || "Sin nombre"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Número de solicitud */}
          <div className="space-y-1.5">
            <Label
              htmlFor="requestNumber"
              className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider"
            >
              N° Solicitud
            </Label>
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-sky-600 transition-colors" />
              <Input
                id="requestNumber"
                placeholder="Buscar radicado..."
                value={filters.requestNumber || ""}
                onChange={(e) =>
                  handleFilterChange("requestNumber", e.target.value)
                }
                className="pl-9 h-10"
              />
            </div>
          </div>

          {/* Nombre del solicitante */}
          <div className="space-y-1.5">
            <Label
              htmlFor="applicantName"
              className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider"
            >
              Solicitante
            </Label>
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-sky-600 transition-colors" />
              <Input
                id="applicantName"
                placeholder="Nombre del cliente..."
                value={filters.applicantName || ""}
                onChange={(e) =>
                  handleFilterChange("applicantName", e.target.value)
                }
                className="pl-9 h-10"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
