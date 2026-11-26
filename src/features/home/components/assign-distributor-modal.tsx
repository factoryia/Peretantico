"use client";

import { useState, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Search, UserCheck, MapPin, Phone, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { AssignmentModalData } from "../types/request";
import { FormDialogShell } from "@/components/common/form-dialog-shell";
import { DialogFooterActions } from "@/components/common/dialog-footer-actions";

interface Distributor {
  id: string;
  title: string;
  documentNumber: string;
  phoneNumber: string;
  email: string;
  currentAvailability: boolean;
  coverageArea: string;
  transportationType: string;
}

interface AssignDistributorModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: AssignmentModalData | null;
  onAssign: (distributorId: string) => Promise<void>;
}

export function AssignDistributorModal({
  isOpen,
  onClose,
  data,
  onAssign,
}: AssignDistributorModalProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDistributor, setSelectedDistributor] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const rawDistributors = useQuery(api.distributors.listAll, isOpen ? {} : "skip");

  const distributors: Distributor[] = useMemo(() => {
    if (!Array.isArray(rawDistributors)) return [];
    return rawDistributors.map((item) => ({
      id: item._id,
      title: item.title,
      documentNumber: item.documentNumber,
      phoneNumber: item.phoneNumber,
      email: item.email || "",
      currentAvailability: item.currentAvailability,
      coverageArea: item.coverageArea?.name || "Sin zona",
      transportationType: item.transportationType?.name || "Sin transporte",
    }));
  }, [rawDistributors]);

  const filteredDistributors = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return distributors;
    return distributors.filter(
      (distributor) =>
        distributor.title.toLowerCase().includes(term) ||
        distributor.documentNumber.includes(term) ||
        distributor.coverageArea.toLowerCase().includes(term)
    );
  }, [searchTerm, distributors]);

  const handleAssign = async () => {
    if (!selectedDistributor) return;

    setIsLoading(true);
    try {
      await onAssign(selectedDistributor);
      onClose();
    } catch (error) {
      console.error("Error al asignar repartidor:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getAvailabilityBadge = (available: boolean) => {
    return available ? (
      <Badge variant="success" className="rounded-full">
        Disponible
      </Badge>
    ) : (
      <Badge variant="destructive" className="rounded-full">
        No disponible
      </Badge>
    );
  };

  if (!data) return null;

  return (
    <FormDialogShell
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
      title="Asignar Repartidor"
      description={`Solicitud: ${data.requestNumber}`}
      icon={UserCheck}
      size="lg"
      footer={
        <DialogFooterActions
          onCancel={onClose}
          submitLabel="Asignar Repartidor"
          onSubmit={handleAssign}
          submitDisabled={!selectedDistributor || isLoading}
          isSubmitting={isLoading}
        />
      }
    >
      <div className="space-y-6 px-6 py-5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
          <Input
            placeholder="Buscar por nombre, documento o zona..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="space-y-3">
          <Label className="text-sm font-medium">
            Repartidores ({filteredDistributors.length})
          </Label>

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {filteredDistributors.map((distributor) => (
              <div
                key={distributor.id}
                className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                  selectedDistributor === distributor.id
                    ? "border-sky-500 bg-sky-50/70"
                    : "border-slate-200 hover:border-slate-300"
                }`}
                onClick={() => setSelectedDistributor(distributor.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="font-medium text-slate-900">{distributor.title}</h4>
                      {getAvailabilityBadge(distributor.currentAvailability)}
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm text-slate-600">
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-4 w-4 text-slate-400" />
                        <span>CC: {distributor.documentNumber}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-slate-400" />
                        <span>{distributor.phoneNumber}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-slate-400" />
                        <span className="truncate">{distributor.email || "Sin correo"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        <span>{distributor.coverageArea}</span>
                      </div>
                    </div>

                    <div className="mt-2">
                      <Badge variant="outline" className="text-xs">
                        {distributor.transportationType}
                      </Badge>
                    </div>
                  </div>

                  <div className="ml-4">
                    <input
                      type="radio"
                      name="distributor"
                      value={distributor.id}
                      checked={selectedDistributor === distributor.id}
                      onChange={() => setSelectedDistributor(distributor.id)}
                      className="h-4 w-4 text-primary"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {rawDistributors === undefined ? (
            <div className="text-center py-8 text-slate-400">
              Cargando repartidores...
            </div>
          ) : filteredDistributors.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              No se encontraron repartidores que coincidan con la búsqueda
            </div>
          ) : null}
        </div>
      </div>
    </FormDialogShell>
  );
}
