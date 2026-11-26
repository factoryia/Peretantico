"use client";

import { useQuery } from "@tanstack/react-query";
import { User, Mail, FileText, BadgeCheck } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Customer } from "../types";
import {
  fetchDocumentTypeTaxonomy,
  getNameFromId,
  fetchProfileById,
} from "../utils/customer";
import { DOCUMENT_TYPE_TAXONOMY_KEY } from "../constants";
import { DataPoint } from "@/features/home/components/data-point";
import { FaWhatsapp } from "react-icons/fa";

interface CustomerDetailViewProps {
  customer: Customer;
  onClose: () => void;
}

export function CustomerDetailView({
  customer,
  onClose,
}: CustomerDetailViewProps) {
  const { data: documentTypeOptions = [] } = useQuery({
    queryKey: [DOCUMENT_TYPE_TAXONOMY_KEY],
    queryFn: fetchDocumentTypeTaxonomy,
  });

  const { data: profileData } = useQuery({
    queryKey: ["profile-by-id", customer.id],
    queryFn: () => fetchProfileById(customer.id),
    enabled: !!customer.id,
  });

  const getDocTypeName = (id: string) => {
    return getNameFromId(id, documentTypeOptions) || id || "No especificado";
  };

  const getInitials = (name: string) => {
    return (
      name
        ?.split(" ")
        .map((word) => word.charAt(0))
        .join("")
        .toUpperCase()
        .slice(0, 2) || "CL"
    );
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
    <div className="flex flex-col bg-white text-slate-900">
      {/* Header */}
      <div className="flex items-center gap-4 p-6 border-b border-slate-200/80 bg-gradient-to-r from-sky-50/80 via-white to-white">
        <Avatar className="h-14 w-14 ring-1 ring-sky-200">
          <AvatarFallback className="bg-gradient-to-br from-sky-50 to-sky-100 text-sky-700 text-lg font-bold">
            {getInitials(customer.fullName)}
          </AvatarFallback>
        </Avatar>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-slate-900">
            {customer.fullName || "Sin nombre"}
          </h2>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="bg-sky-50 text-sky-700 border-sky-200 text-[10px] uppercase font-semibold py-0.5"
            >
              <BadgeCheck className="w-3 h-3 mr-1" /> Cliente Activo
            </Badge>
          </div>
        </div>
      </div>

      {/* Content in single column */}
      <div className="p-6">
        <div className="text-slate-500 text-[11px] uppercase tracking-wider font-bold flex items-center gap-2 pb-5">
          <User className="size-4 text-sky-600" />
          Datos del Cliente
        </div>

        <DataPoint
          label="Nombre Completo"
          value={formatValue(customer.fullName)}
        />

        <div className="grid grid-cols-2 gap-4">
          <DataPoint
            label="Tipo de Documento"
            value={formatValue(getDocTypeName(customer.documentType))}
          />
          <DataPoint
            label="Número de Documento"
            value={formatValue(customer.documentNumber)}
          />
        </div>

        <DataPoint
          label="Teléfono / WhatsApp"
          value={
            customer.phoneNumber ? (
              <span className="flex items-center gap-2">
                <FaWhatsapp className="text-green-600" /> {customer.phoneNumber}
              </span>
            ) : (
              formatValue(null, "Sin registro")
            )
          }
        />

        <DataPoint
          label="Correo Electrónico"
          value={
            customer.email ? (
              <span className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-gray-400" /> {customer.email}
              </span>
            ) : (
              formatValue(null, "Sin registro")
            )
          }
        />

        <div className="grid grid-cols-2 gap-4">
          <DataPoint
            label="Departamento"
            value={formatValue(customer.department)}
          />
          <DataPoint
            label="Municipio"
            value={formatValue(customer.municipality)}
          />
        </div>

        <DataPoint
          label="Dirección de Residencia"
          value={formatValue(customer.address, "Sin dirección")}
          noBorder
        />

        {((profileData?.attachments && profileData.attachments.length > 0) ||
          (customer.attachments && customer.attachments.length > 0)) && (
          <div className="mt-4 pt-4 border-t border-slate-200/80">
            <div className="text-slate-500 text-[11px] uppercase tracking-wider font-bold flex items-center gap-2 mb-4">
              <FileText className="size-4 text-sky-600" />
              Documentos Adjuntos
            </div>
            <div className="space-y-2">
              {(profileData?.attachments ?? customer.attachments ?? []).map(
                (att: any) => {
                  const url = att.url;
                  return (
                    <div
                      key={att.id}
                      className="flex items-center p-3 surface-panel rounded-xl"
                    >
                      <FileText className="w-5 h-5 text-sky-600 mr-3" />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-slate-900">
                          {att.fileName || "Documento"}
                        </p>
                        <p className="text-[10px] text-slate-500 uppercase font-semibold">
                          {att.mimeType || "Archivo"}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-sky-600 hover:text-sky-700 hover:bg-sky-50 font-semibold text-xs uppercase"
                        onClick={() => {
                          if (url) window.open(url, "_blank");
                        }}
                      >
                        Ver
                      </Button>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end p-5 border-t border-slate-200/80 bg-slate-50/80">
        <Button onClick={onClose} className="px-6">
          Cerrar Detalle
        </Button>
      </div>
    </div>
  );
}
