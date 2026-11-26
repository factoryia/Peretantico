"use client";
import { useState, useTransition } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SearchInput } from "@/components/common/search-input";
import { Paginator } from "@/components/common/paginator";
import { TableSkeleton } from "@/components/common/skeletons/table-skeleton";
import type { SpecialDate } from "../../types";
import type { SpecialDateFormValues } from "../../schemas";
import { SpecialDateDialog } from "./special-date-dialog";
import { SpecialDateDetailDialog } from "./special-date-detail-dialog";
import { SpecialDateTable } from "./special-date-table";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertModal } from "@/components/common/alert-modal";

export function SpecialDatesTab() {
  const [isPending, startTransition] = useTransition();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [editingDate, setEditingDate] = useState<SpecialDate | null>(null);
  const [viewingDate, setViewingDate] = useState<SpecialDate | null>(null);
  const [dateToDelete, setDateToDelete] = useState<SpecialDate | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const rawSpecialDates = useQuery(api.specialDates.list, { searchTerm });
  const createSpecialDate = useMutation(api.specialDates.create);
  const updateSpecialDate = useMutation(api.specialDates.update);
  const removeSpecialDate = useMutation(api.specialDates.remove);

  const isLoading = rawSpecialDates === undefined;

  // Map Convex data to SpecialDate type
  const mappedSpecialDates: SpecialDate[] = (rawSpecialDates || []).map((d) => ({
    id: d._id,
    title: d.title,
    description: d.description,
    date: d.date,
    repeat: d.repeat,
    status: d.status,
    createdAt: new Date(d._creationTime).toISOString(),
    updatedAt: new Date(d._creationTime).toISOString(),
  }));

  const totalItems = mappedSpecialDates.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const specialDates = mappedSpecialDates.slice(startIndex, endIndex);

  const handleEdit = (date: SpecialDate) => {
    setEditingDate(date);
    setIsDialogOpen(true);
  };

  const handleView = (date: SpecialDate) => {
    setViewingDate(date);
    setIsDetailDialogOpen(true);
  };

  const handleDelete = () => {
    if (!dateToDelete) return;
    startTransition(async () => {
      try {
        await removeSpecialDate({
          id: dateToDelete.id as Id<"specialDates">,
        });
        toast.success("Fecha especial eliminada");
      } catch {
        toast.error("Error al eliminar la fecha especial");
      } finally {
        setIsAlertOpen(false);
        setDateToDelete(null);
      }
    });
  };

  const handleCreateOrUpdate = async (formData: SpecialDateFormValues) => {
    try {
      if (editingDate) {
        await updateSpecialDate({
          id: editingDate.id as Id<"specialDates">,
          title: formData.title,
          description: formData.description,
          date: formData.date,
          repeat: formData.repeat === "si",
          status: formData.status === "activo",
        });
        toast.success("Fecha especial actualizada");
      } else {
        await createSpecialDate({
          title: formData.title,
          description: formData.description,
          date: formData.date,
          repeat: formData.repeat === "si",
          status: formData.status === "activo",
        });
        toast.success("Fecha especial creada");
      }
      setIsDialogOpen(false);
      setEditingDate(null);
    } catch {
      toast.error("Error al guardar la fecha especial");
    }
  };

  return (
    <>
      <AlertModal
        description={
          dateToDelete
            ? `Esta acción no se puede deshacer. Se eliminará permanentemente la fecha especial "${dateToDelete.title}".`
            : "Esta acción no se puede deshacer. Se eliminará permanentemente la fecha especial seleccionada."
        }
        isSubmitting={isPending}
        open={isAlertOpen}
        onSubmit={handleDelete}
        onOpenChange={(open) => {
          if (!open) setDateToDelete(null);
          setIsAlertOpen(open);
        }}
      />
      <SpecialDateDialog
        key={editingDate ? editingDate.id : "new"}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSubmit={handleCreateOrUpdate}
        editingDate={editingDate}
      />
      <SpecialDateDetailDialog
        open={isDetailDialogOpen}
        onOpenChange={setIsDetailDialogOpen}
        viewingDate={viewingDate}
      />
      <div className="space-y-6">
        <Card className="overflow-hidden py-0 gap-0">
          <CardHeader className="border-b border-slate-200/80 bg-gradient-to-r from-sky-50/70 via-white to-white px-6 py-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg font-semibold tracking-tight text-slate-900">
                  Fechas Especiales
                </CardTitle>
                <CardDescription className="text-xs text-slate-500 mt-1">
                  Gestiona fechas especiales para el sistema de notificaciones.
                </CardDescription>
              </div>
              <Button
                size="sm"
                className="h-9 px-4"
                onClick={() => {
                  setEditingDate(null);
                  setIsDialogOpen(true);
                }}
              >
                Nueva Fecha
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <SearchInput
              placeholder="Buscar fechas especiales..."
              value={searchTerm}
              onValueChange={setSearchTerm}
            />
          </CardContent>
        </Card>
        <Card className="overflow-hidden py-0 gap-0">
          <CardHeader className="border-b border-slate-200/80 px-6 py-4">
            <CardTitle className="text-base font-semibold text-slate-900">Lista de Fechas Especiales</CardTitle>
            <CardDescription className="text-xs text-slate-500">
              {isLoading
                ? "Cargando..."
                : `${specialDates.length} fecha(s) encontrada(s)`}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5">
            {isLoading ? (
              <TableSkeleton />
            ) : (
              <>
                <SpecialDateTable
                  specialDates={specialDates}
                  onEdit={handleEdit}
                  onView={handleView}
                  onDelete={(date) => {
                    setDateToDelete(date);
                    setIsAlertOpen(true);
                  }}
                />
                <Paginator
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                  pageSize={pageSize}
                  onPageSizeChange={setPageSize}
                />
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
