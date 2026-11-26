"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Eye, Trash2, AlertCircle, Edit } from "lucide-react";
import {
  assignDistributorToRequest,
  assignApplicantToRequest,
  updateRequest,
} from "../utils/request";
import type {
  RequestFilters,
  AssignmentModalData,
  UpdateRequestPayload,
} from "../types/request";
import { useDeleteRequestMutation } from "../hooks/use-request-mutations";
import { TableSkeleton } from "./skeletons/table-skeleton";
import { EmptyState } from "./empty-state";
import {
  useCompleteRequests,
  type CompleteRequest,
} from "../utils/complete-request";
import { RequestsTableDialogs } from "./requests-table-dialogs";
import { Paginator } from "@/components/common/paginator";

interface RequestsTableProps {
  filters?: RequestFilters;
  onRefresh?: () => void;
  onCreateNew?: () => void;
}

export function RequestsTable({
  filters = {},
  onCreateNew,
}: RequestsTableProps) {
  const [deleteRequestId, setDeleteRequestId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Estados para los modales - inicializados como false
  const [modals, setModals] = useState({
    detail: false,
    assignDistributor: false,
    assignApplicant: false,
    edit: false,
  });
  const [selectedRequest, setSelectedRequest] =
    useState<CompleteRequest | null>(null);
  const [assignmentData, setAssignmentData] =
    useState<AssignmentModalData | null>(null);
  const [editingRequest, setEditingRequest] = useState<CompleteRequest | null>(
    null
  );

  const {
    data: completeRequestsData,
    isLoading,
    error,
    refetch,
    isFetching,
  } = useCompleteRequests({
    ...filters,
    page: currentPage,
    limit: pageSize,
  });

  const deleteRequestMutation = useDeleteRequestMutation();

  // Función para limpiar todos los estados de modales
  const clearAllModalStates = useCallback(() => {
    setModals({
      detail: false,
      assignDistributor: false,
      assignApplicant: false,
      edit: false,
    });
    setSelectedRequest(null);
    setAssignmentData(null);
    setEditingRequest(null);
    setDeleteRequestId(null);
  }, []);

  // Limpiar estados cuando cambie la página
  useEffect(() => {
    clearAllModalStates();
  }, [currentPage, clearAllModalStates]);

  // Limpieza al desmontar el componente
  useEffect(() => {
    return () => {
      clearAllModalStates();
    };
  }, [clearAllModalStates]);

  const handleDeleteRequest = async () => {
    if (!deleteRequestId) return;

    try {
      await deleteRequestMutation.mutateAsync(deleteRequestId);
      setDeleteRequestId(null);
      refetch();
    } catch (error) {
      console.error("Error deleting request:", error);
    }
  };

  const handleAssignDistributorSubmit = async (distributorId: string) => {
    try {
      const requestId = assignmentData?.requestId || selectedRequest?.id;

      if (requestId) {
        await assignDistributorToRequest(requestId, distributorId);
        await refetch();
      }
      handleCloseModal("assignDistributor");
    } catch (error) {
      console.error("Error al asignar repartidor:", error);
      throw error;
    }
  };

  const handleAssignApplicantSubmit = async (applicantId: string) => {
    try {
      const requestId = assignmentData?.requestId || selectedRequest?.id;

      if (requestId) {
        await assignApplicantToRequest(requestId, applicantId);
        await refetch();
      }
      handleCloseModal("assignApplicant");
    } catch (error) {
      console.error("Error al asignar solicitante:", error);
      throw error;
    }
  };

  const handleUpdateRequest = async (
    requestId: string,
    data: UpdateRequestPayload
  ) => {
    if (requestId) {
      await updateRequest(requestId, data);
      await refetch();
    }
  };

  // Handlers optimizados para modales
  const handleViewDetail = useCallback(
    (request: CompleteRequest) => {
      clearAllModalStates();
      setTimeout(() => {
        setSelectedRequest(request);
        setModals((prev) => ({ ...prev, detail: true }));
      }, 0);
    },
    [clearAllModalStates]
  );

  const handleEditRequest = useCallback(
    (request: CompleteRequest) => {
      clearAllModalStates();
      setTimeout(() => {
        setEditingRequest(request);
        setModals((prev) => ({ ...prev, edit: true }));
      }, 0);
    },
    [clearAllModalStates]
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      if (newPage === currentPage) return;

      clearAllModalStates();
      // Usar setTimeout para asegurar que la limpieza se complete antes del cambio de página
      setTimeout(() => {
        setCurrentPage(newPage);
      }, 0);
    },
    [currentPage, clearAllModalStates]
  );

  const handlePageSizeChange = useCallback(
    (newSize: number) => {
      setPageSize(newSize);
      setCurrentPage(1);
      clearAllModalStates();
    },
    [clearAllModalStates]
  );

  // Handlers para cerrar modales
  const handleCloseModal = useCallback((modalName: keyof typeof modals) => {
    setModals((prev) => ({ ...prev, [modalName]: false }));

    // Limpiar datos relacionados después de un pequeño delay
    setTimeout(() => {
      if (modalName === "detail") setSelectedRequest(null);
      if (modalName === "assignDistributor" || modalName === "assignApplicant")
        setAssignmentData(null);
      if (modalName === "edit") setEditingRequest(null);
    }, 300);
  }, []);

  const totalItems = completeRequestsData?.meta?.count || 0;
  const totalPages = Math.ceil(totalItems / pageSize);

  // Estado de carga
  if (isLoading) {
    return <TableSkeleton />;
  }

  // Estado de error
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Error al cargar solicitudes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-red-600">
            <AlertCircle className="h-5 w-5" />
            <span>Error: {(error as any).message}</span>
          </div>
          <Button onClick={() => refetch()} className="mt-4" variant="outline">
            Reintentar
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Estado vacío cuando no hay resultados
  if (completeRequestsData?.data.length === 0) {
    return (
      <EmptyState
        title="No se encontraron resultados"
        description="No hay solicitudes que coincidan con los filtros aplicados"
        onRefresh={refetch}
        onCreateNew={onCreateNew}
      />
    );
  }

  return (
    <div className="surface-card rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200/80">
        <div>
          <h3 className="text-base font-semibold leading-none tracking-tight text-slate-900">
            Listado de Solicitudes
          </h3>
          <p className="text-xs text-slate-500 mt-1.5">
            {totalItems} {totalItems === 1 ? "solicitud encontrada" : "solicitudes encontradas"}
          </p>
        </div>
        <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold tabular-nums text-sky-700">
          Página {currentPage} de {Math.max(1, totalPages)}
        </span>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[150px] py-3.5 px-6">
                Número
              </TableHead>
              <TableHead className="py-3.5 px-6">
                Cliente
              </TableHead>
              <TableHead className="py-3.5 px-6">
                Servicio
              </TableHead>
              <TableHead className="py-3.5 px-6">
                Repartidor
              </TableHead>
              <TableHead className="py-3.5 px-6">
                Estado
              </TableHead>
              <TableHead className="text-center py-3.5 px-6">
                Acciones
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {completeRequestsData?.data.map((requestData) => {
              const mapRequestStatusToLabel = (status?: string | null) => {
                switch (status) {
                  case "Atendida":
                    return "Atendida";
                  case "EnProceso":
                    return "En proceso";
                  case "Finalizada":
                    return "Finalizada";
                  case "Incompleta":
                    return "Incompleta";
                  default:
                    return "Sin estado";
                }
              };

              const mapRequestStatusToVariant = (
                status?: string | null,
              ): "nuevo" | "en-proceso" | "atendida" | "completado" | "cancelado" | "sin-estado" => {
                switch (status) {
                  case "Atendida":
                    return "atendida";
                  case "EnProceso":
                    return "en-proceso";
                  case "Finalizada":
                    return "completado";
                  case "Incompleta":
                    return "cancelado";
                  default:
                    return "sin-estado";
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
                    return requestData.subservice?.name || "Solicitud";
                }
              };

              const statusLabel = mapRequestStatusToLabel(
                requestData.requestStatus,
              );
              const variant = mapRequestStatusToVariant(
                requestData.requestStatus,
              );
              const serviceType = requestData.infoService?.type;

              const statusStyles = {
                nuevo:
                  "bg-emerald-50 text-emerald-700 border-emerald-200",
                "en-proceso":
                  "bg-amber-50 text-amber-700 border-amber-200",
                atendida:
                  "bg-indigo-50 text-indigo-700 border-indigo-200",
                completado:
                  "bg-emerald-50 text-emerald-700 border-emerald-200",
                cancelado:
                  "bg-rose-50 text-rose-700 border-rose-200",
                "sin-estado":
                  "bg-slate-100 text-slate-600 border-slate-200",
              };

              const dotStyles = {
                nuevo: "bg-emerald-500",
                "en-proceso": "bg-amber-500",
                atendida: "bg-indigo-500",
                completado: "bg-emerald-500",
                cancelado: "bg-rose-500",
                "sin-estado": "bg-slate-400",
              };

              return (
                <TableRow key={requestData.id}>
                  <TableCell className="py-3.5 px-6">
                    <span className="inline-flex items-center rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 font-mono text-xs font-semibold text-sky-700">
                      {requestData.field_application_number}
                    </span>
                  </TableCell>
                  <TableCell className="py-3.5 px-6">
                    <div className="flex flex-col">
                      {requestData.applicant?.name &&
                      requestData.applicant.name !== "Unknown" ? (
                        <span className="font-semibold text-slate-900 text-sm">
                          {requestData.applicant.name}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic text-xs">
                          Sin nombre
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="py-3.5 px-6">
                    <span className="text-slate-600 text-sm">
                      {getServiceTitle(serviceType)}
                    </span>
                  </TableCell>
                  <TableCell className="py-3.5 px-6">
                    {requestData.distributor?.name ? (
                      <span className="text-slate-800 text-sm font-medium">
                        {requestData.distributor.name}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-500">
                        Sin asignar
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="py-3.5 px-6">
                    <Badge
                      variant="outline"
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyles[variant]}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${dotStyles[variant]}`} />
                      {statusLabel}
                    </Badge>
                  </TableCell>

                  <TableCell className="py-3.5 px-6">
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleViewDetail(requestData)}
                        className="h-8 w-8 text-slate-500 hover:text-sky-700 hover:bg-sky-50"
                        title="Ver detalle"
                        disabled={isFetching}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEditRequest(requestData)}
                        className="h-8 w-8 text-slate-500 hover:text-amber-700 hover:bg-amber-50"
                        title="Editar"
                        disabled={isFetching}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteRequestId(requestData.id)}
                        className="h-8 w-8 text-slate-500 hover:text-rose-700 hover:bg-rose-50"
                        title="Eliminar"
                        disabled={isFetching}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="px-6 py-4 border-t border-slate-200/80 bg-slate-50/70">
        <Paginator
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          pageSize={pageSize}
          onPageSizeChange={handlePageSizeChange}
        />
      </div>

      <RequestsTableDialogs
        modals={modals}
        selectedRequest={selectedRequest}
        editingRequest={editingRequest}
        assignmentData={assignmentData}
        deleteRequestId={deleteRequestId}
        onCloseModal={handleCloseModal}
        onAssignDistributor={handleAssignDistributorSubmit}
        onAssignApplicant={handleAssignApplicantSubmit}
        onConfirmDelete={handleDeleteRequest}
        setDeleteRequestId={setDeleteRequestId}
        onUpdateRequest={handleUpdateRequest}
      />
    </div>
  );
}
