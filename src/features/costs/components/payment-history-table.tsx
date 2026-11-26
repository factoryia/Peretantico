"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { Payment } from "../utils/costs";
import { History, ReceiptText } from "lucide-react";

interface PaymentHistoryTableProps {
  payments: Payment[];
}

export function PaymentHistoryTable({ payments }: PaymentHistoryTableProps) {
  const formatCurrency = (value: number | undefined) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0,
    }).format(value || 0);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5 px-1">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700 ring-1 ring-amber-200/70">
          <History className="h-4 w-4" />
        </div>
        <h3 className="text-base font-semibold text-slate-900">
          Historial de Pagos Realizados
        </h3>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
        <Table className="w-full min-w-[760px]">
          <TableHeader>
            <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
              <TableHead className="py-3.5 px-5">ID Pago</TableHead>
              <TableHead className="py-3.5 px-5">Fecha</TableHead>
              <TableHead className="py-3.5 px-5">Concepto</TableHead>
              <TableHead className="py-3.5 px-5 text-right">Valor Total</TableHead>
              <TableHead className="text-center py-3.5 px-5">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center py-12 text-slate-500"
                >
                  <div className="flex flex-col items-center gap-2">
                    <ReceiptText className="h-8 w-8 text-slate-400" />
                    <span className="text-sm">
                      No hay registros de pagos previos para este repartidor.
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="py-3.5 px-5">
                    <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                      {payment.id.split("-").pop()?.toUpperCase() || payment.id}
                    </span>
                  </TableCell>
                  <TableCell className="text-slate-500 tabular-nums py-3.5 px-5 text-xs">
                    {payment.createdAt
                      ? format(new Date(payment.createdAt), "dd/MM/yyyy HH:mm", {
                          locale: es,
                        })
                      : "N/A"}
                  </TableCell>
                  <TableCell className="text-slate-800 font-medium py-3.5 px-5 text-sm max-w-[300px] truncate">
                    {payment.title || payment.observations || "Pago de servicios"}
                  </TableCell>
                  <TableCell className="text-right font-bold text-emerald-700 tabular-nums py-3.5 px-5 text-sm">
                    {formatCurrency(payment.totalAmount)}
                  </TableCell>
                  <TableCell className="text-center py-3.5 px-5">
                    <Badge
                      variant="outline"
                      className={`rounded-full font-semibold text-[10px] uppercase tracking-wider px-2.5 py-0.5 ${
                        payment.status === "Pagado"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      {payment.status || "Pagado"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
