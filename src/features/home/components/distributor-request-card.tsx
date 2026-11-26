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
    <article className="group surface-kpi flex items-stretch gap-0 overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-0.5">
      <div className="flex w-[76px] shrink-0 flex-col items-center justify-center border-r border-slate-200/80 bg-gradient-to-b from-sky-50 to-blue-50/70 px-2 py-4">
        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700">
          {date.month}
        </span>
        <span className="mt-0.5 text-2xl font-bold leading-none text-[#0A4A73] tabular-nums">
          {date.day}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-xs font-semibold uppercase tracking-wide text-sky-700">
              {request.field_application_number}
            </span>
            <DeliveryStatusBadge status={request.requestStatus} />
          </div>

          <h3 className="truncate text-base font-semibold tracking-tight text-slate-900">
            {clientName}
          </h3>

          <div className="flex items-start gap-1.5 text-sm text-slate-600">
            <MapPin className="mt-0.5 size-4 shrink-0 text-sky-600" />
            <span className="line-clamp-2">{address}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Package className="size-3.5 text-sky-600" />
              {serviceName}
            </span>
            <span className="text-slate-300">·</span>
            <span>{date.full}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center sm:pl-2">
          <Button
            type="button"
            onClick={() => onManage?.(request)}
            className="h-10 w-full rounded-xl px-5 font-semibold sm:w-auto"
          >
            {closed ? "Ver detalle" : "Gestionar entrega"}
            <ArrowRight className="ml-1 size-4 transition-transform group-hover:translate-x-0.5" />
          </Button>
        </div>
      </div>
    </article>
  );
}
