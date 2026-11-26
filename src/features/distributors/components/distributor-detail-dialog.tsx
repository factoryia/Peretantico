"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { User, MapPin, Car, FileText, Mail, BadgeCheck } from "lucide-react";
import type { Distributor } from "@/features/distributors/types/distributors";
import { DataPoint } from "@/features/home/components/data-point";
import { FaWhatsapp } from "react-icons/fa";

interface DistributorDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  distributor: Distributor | null;
}

export function DistributorDetailDialog({
  open,
  onOpenChange,
  distributor,
}: DistributorDetailDialogProps) {
  if (!distributor) return null;

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const calculateDaysWorking = (entryDate: string) => {
    const entry = new Date(entryDate);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - entry.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const formatValue = (
    value: string | null | undefined,
    fallback: string = "No proporcionado"
  ) => {
    if (!value || value.trim() === "")
      return (
        <span className="text-slate-400 italic font-normal">{fallback}</span>
      );
    return value;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto p-0 border border-slate-200/80 shadow-xl">
        <div className="bg-white text-slate-900">
          <DialogHeader className="flex flex-row items-center gap-4 p-6 border-b border-slate-200/80 bg-gradient-to-r from-sky-50/80 via-white to-white space-y-0">
            <Avatar className="h-14 w-14 ring-1 ring-sky-200">
              <AvatarFallback className="bg-gradient-to-br from-sky-50 to-sky-100 text-sky-700 font-bold text-lg">
                {getInitials(distributor.title)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1.5">
              <DialogTitle className="text-lg font-bold text-slate-900 tracking-tight">
                {distributor.title || "Sin nombre"}
              </DialogTitle>
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className={`text-[10px] uppercase font-semibold py-0.5 px-2 ${
                    distributor.currentAvailability
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}
                >
                  <div
                    className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                      distributor.currentAvailability
                        ? "bg-emerald-500 animate-pulse"
                        : "bg-rose-500"
                    }`}
                  />
                  {distributor.currentAvailability
                    ? "Disponible"
                    : "No disponible"}
                </Badge>
                <Badge
                  variant="outline"
                  className="text-[10px] uppercase font-semibold py-0.5 px-2 border-sky-200 bg-sky-50 text-sky-700"
                >
                  <BadgeCheck className="w-3 h-3 mr-1" /> Repartidor
                </Badge>
              </div>
            </div>
            <DialogDescription className="sr-only">
              Información detallada del repartidor
            </DialogDescription>
          </DialogHeader>

          <div className="p-6">
            {/* Personal Section */}
            <div className="text-slate-500 text-[11px] uppercase tracking-wider font-bold flex items-center gap-2 pb-5">
              <User className="size-4 text-sky-600" />
              Información del Repartidor
            </div>

            <DataPoint
              label="Nombre Completo"
              value={formatValue(distributor.title)}
            />

            <div className="grid grid-cols-2 gap-4">
              <DataPoint
                label="Tipo de Documento"
                value={formatValue(distributor.documentType?.name)}
              />
              <DataPoint
                label="Número de Documento"
                value={formatValue(distributor.documentNumber)}
              />
            </div>

            <DataPoint
              label="Teléfono / WhatsApp"
              value={
                distributor.phoneNumber ? (
                  <span className="flex items-center gap-2">
                    <FaWhatsapp className="text-green-600" />{" "}
                    {distributor.phoneNumber}
                  </span>
                ) : (
                  formatValue(null, "Sin registro")
                )
              }
            />

            <DataPoint
              label="Correo Electrónico"
              value={
                distributor.email ? (
                  <span className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-gray-400" />{" "}
                    {distributor.email}
                  </span>
                ) : (
                  formatValue(null, "Sin registro")
                )
              }
            />

            {/* Operative Section */}
            <div className="text-slate-500 text-[11px] uppercase tracking-wider font-bold flex items-center gap-2 pt-5 pb-5">
              <Car className="size-4 text-sky-600" />
              Información Operativa
            </div>

            <div className="grid grid-cols-2 gap-4">
              <DataPoint
                label="Vehículo / Transporte"
                value={formatValue(distributor.transportationType?.name)}
              />
              <DataPoint
                label="ID / Placa Vehículo"
                value={formatValue(distributor.vehicleId, "Sin placa")}
              />
            </div>

            <DataPoint
              label="Zona de Cobertura"
              value={
                distributor.coverageArea?.name ? (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-sky-600" />
                    <span>{distributor.coverageArea.name}</span>
                  </div>
                ) : (
                  formatValue(null, "Sin zona")
                )
              }
            />

            <DataPoint
              label="Tiempo en el equipo"
              value={`${calculateDaysWorking(distributor.entryDate)} días`}
              highlight
            />

            {/* Observations */}
            {distributor.observations && (
              <div className="mt-4 pt-4 border-t border-slate-200/80">
                <div className="text-slate-500 text-[11px] uppercase tracking-wider font-bold flex items-center gap-2 mb-3">
                  <FileText className="size-4 text-sky-600" />
                  Observaciones
                </div>
                <div className="surface-panel p-4 rounded-xl">
                  <p className="text-sm text-slate-700 italic leading-relaxed">
                    "{distributor.observations}"
                  </p>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-6">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cerrar
              </Button>
              <Button onClick={() => onOpenChange(false)}>
                Entendido
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
