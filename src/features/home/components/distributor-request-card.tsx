import { ArrowRight, MapPin, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeliveryStatusBadge } from "@/components/common/delivery-status-badge";
import type { CompleteRequest } from "../utils/complete-request";
import {
  formatDistributorRequestDate,
  getDistributorAddress,
  getDistributorClientName,
  getDistributorServiceName,
  isDeliveryClosed,
} from "../utils/distributor-request-helpers";

interface DistributorRequestCardProps {
  request: CompleteRequest;
  onManage?: (request: CompleteRequest) => void;
}

export function DistributorRequestCard({ request, onManage }: DistributorRequestCardProps) {
  const closed = isDeliveryClosed(request);
  const date = formatDistributorRequestDate(request.created);
  const clientName = getDistributorClientName(request);
  const address = getDistributorAddress(request);
  const serviceName = getDistributorServiceName(request);

  return (
    <article className="group flex items-stretch gap-0 overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm transition-all hover:border-orange-200 hover:shadow-md">
      <div className="flex w-[72px] shrink-0 flex-col items-center justify-center border-r border-orange-100 bg-orange-50 px-2 py-4">
        <span className="text-[10px] font-bold uppercase tracking-wider text-orange-500">
          {date.month}
        </span>
        <span className="text-2xl font-black leading-none text-orange-600">{date.day}</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold uppercase tracking-wide text-orange-600">
              {request.field_application_number}
            </span>
            <DeliveryStatusBadge status={request.requestStatus} />
          </div>

          <h3 className="truncate text-base font-bold uppercase tracking-tight text-slate-900">
            {clientName}
          </h3>

          <div className="flex items-start gap-1.5 text-sm text-slate-600">
            <MapPin className="mt-0.5 size-4 shrink-0 text-orange-400" />
            <span className="line-clamp-2">{address}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Package className="size-3.5 text-orange-400" />
              {serviceName}
            </span>
            <span>{date.full}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center sm:pl-2">
          <Button
            type="button"
            onClick={() => onManage?.(request)}
            className="h-11 w-full rounded-xl bg-orange-600 px-5 font-semibold text-white shadow-sm hover:bg-orange-700 sm:w-auto"
          >
            {closed ? "Ver detalle" : "Gestionar entrega"}
            <ArrowRight className="ml-2 size-4" />
          </Button>
        </div>
      </div>
    </article>
  );
}
