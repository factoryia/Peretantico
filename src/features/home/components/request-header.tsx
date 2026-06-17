import type { ServiceType } from "@/types/global";
import {
  Church,
  Droplets,
  FilePlus,
  FileText,
  FileUser,
  Home,
} from "lucide-react";
import { RequestStatusBadge } from "@/components/common/request-status-badge";

interface RequestHeaderProps {
  requestId: string;
  createdDate: string;
  status: string;
  type: ServiceType;
}

export function getRequestTitle(type: ServiceType, requestId: string): string {
  switch (type) {
    case "node--civil_registry_request":
      return "Solicitud Registro Civil";
    case "node--death_certificate_request":
      return "Partida de Defunción";
    case "node--marriage_certificate_request":
      return "Solicitud Partida Matrimonio";
    case "node--request_medication":
      return `Solicitud #${requestId}`;
    case "node--water_sample_fridge":
      return "Cert. Entrega Agua";
    case "node--property_certification":
      return "Cert. Propiedad";
    case "node--medical_bills":
      return "Solicitud Recibo Médico";
    case "node--property_unbundling_request":
      return "Solicitud Desenglobe";
    default:
      return "Solicitud";
  }
}

export function getRequestSubtitle(
  type: ServiceType,
  requestId: string,
  createdDate: string
): string {
  if (type === "node--request_medication") {
    return `Creada el: ${createdDate}`;
  }
  if (
    type === "node--water_sample_fridge" ||
    type === "node--property_certification" ||
    type === "node--medical_bills" ||
    type === "node--property_unbundling_request"
  ) {
    return `Ticket: #${requestId}`;
  }
  return `ID Solicitud: #${requestId}`;
}

export function RequestHeader({
  requestId,
  createdDate,
  status,
  type,
}: RequestHeaderProps) {
  const renderTitle = () => getRequestTitle(type, requestId);
  const renderSubtitle = () => getRequestSubtitle(type, requestId, createdDate);

  const renderIcon = () => {
    switch (type) {
      case "node--civil_registry_request":
        return <FileUser className="size-6" />;
      case "node--death_certificate_request":
        return <FileText className="size-6" />;
      case "node--marriage_certificate_request":
        return <Church className="size-6" />;
      case "node--request_medication":
        return <FilePlus className="size-6" />;
      case "node--water_sample_fridge":
        return <Droplets className="size-6" />;
      case "node--property_certification":
      case "node--property_unbundling_request":
        return <Home className="size-6" />;
      default:
        return <FileText className="size-6" />;
    }
  };

  return (
    <div className="bg-white p-5 pt-10 flex flex-col items-center justify-center flex-wrap gap-3 border-b">
      <div>
        <h1 className="text-xl text-center font-semibold text-blue-600 flex items-center justify-center gap-2">
          {/* <FileText className="w-6 h-6" /> */}
          {renderIcon()}
          {/* Solicitud #{requestId} */}
          {renderTitle()}
        </h1>
        <p className="text-[13.6px] text-gray-500 mb-0 ml-8 mt-1.5 text-center">
          {/* Creada el: {createdDate} */}
          {renderSubtitle()}
        </p>
      </div>
      <RequestStatusBadge label={status} status={status} />
    </div>
  );
}
