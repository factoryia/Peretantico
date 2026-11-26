"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { Request } from "../types";
import { Receipt } from "lucide-react";

interface FinishedRequestsTableProps {
  requests: Request[];
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  disabled?: boolean;
}

export function FinishedRequestsTable({
  requests,
  selectedIds,
  onSelectionChange,
  disabled = false,
}: FinishedRequestsTableProps) {
  const isAllSelected =
    requests.length > 0 && selectedIds.length === requests.length;

  const toggleAll = () => {
    if (isAllSelected) {
      onSelectionChange([]);
    } else {
      onSelectionChange(requests.map((r) => r.id));
    }
  };

  const toggleOne = (id: string) => {
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((selectedId) => selectedId !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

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

  const mapRequestStatusToColor = (statusName?: string | null) => {
    switch (statusName) {
      case "Atendida":
      case "Finalizada":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "En proceso":
      case "EnProceso":
        return "bg-sky-50 text-sky-700 border-sky-200";
      case "Incompleta":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
        <Table className="w-full min-w-[900px]">
          <TableHeader>
            <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
              {!disabled && (
                <TableHead className="w-[50px] text-center py-3.5">
                  <div className="flex items-center justify-center">
                    <Checkbox
                      checked={isAllSelected}
                      onCheckedChange={toggleAll}
                      aria-label="Select all"
                      className="cursor-pointer"
                    />
                  </div>
                </TableHead>
              )}
              <TableHead className="py-3.5 px-5">ID Solicitud</TableHead>
              <TableHead className="py-3.5 px-5">Fecha</TableHead>
              <TableHead className="py-3.5 px-5">Repartidor</TableHead>
              <TableHead className="py-3.5 px-5">Cliente</TableHead>
              <TableHead className="py-3.5 px-5">Tipo de Servicio</TableHead>
              <TableHead className="text-center py-3.5 px-5">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={disabled ? 6 : 7}
                  className="text-center py-14 text-slate-500"
                >
                  <div className="flex flex-col items-center gap-2">
                    <Receipt className="h-8 w-8 text-slate-400" />
                    <span className="text-sm">
                      No se encontraron solicitudes pendientes de pago para este repartidor.
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              requests.map((request) => {
                const isSelected = selectedIds.includes(request.id);
                return (
                  <TableRow
                    key={request.id}
                    className={
                      isSelected ? "bg-sky-50/90 hover:bg-sky-100/70" : undefined
                    }
                  >
                    {!disabled && (
                      <TableCell className="text-center py-3.5">
                        <div className="flex items-center justify-center">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleOne(request.id)}
                            aria-label={`Select ${request.applicationNumber}`}
                            className="cursor-pointer"
                          />
                        </div>
                      </TableCell>
                    )}
                    <TableCell className="py-3.5 px-5">
                      <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-xs font-semibold text-sky-700">
                        {request.applicationNumber}
                      </span>
                    </TableCell>
                    <TableCell className="text-slate-500 tabular-nums py-3.5 px-5 text-xs">
                      {request.created
                        ? format(new Date(request.created), "dd/MM/yyyy HH:mm", {
                            locale: es,
                          })
                        : "N/A"}
                    </TableCell>
                    <TableCell className="text-slate-700 font-medium py-3.5 px-5 text-sm">
                      {request.distributor?.title || "Sin repartidor"}
                    </TableCell>
                    <TableCell className="py-3.5 px-5">
                      {request.applicant?.fullName &&
                      request.applicant.fullName !== "Unknown" ? (
                        <span className="font-semibold text-slate-900 text-sm">
                          {request.applicant.fullName}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic text-xs">
                          Sin nombre
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-slate-700 py-3.5 px-5 text-sm">
                      {getServiceTitle(request.infoServiceType)}
                    </TableCell>
                    <TableCell className="text-center py-3.5 px-5">
                      <Badge
                        variant="outline"
                        className={`rounded-full font-semibold text-[10px] uppercase tracking-wider px-2.5 py-0.5 ${mapRequestStatusToColor(
                          request.serviceStatus?.name || "Finalizado"
                        )}`}
                      >
                        {request.serviceStatus?.name || "Finalizado"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
