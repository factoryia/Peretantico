"use client";

import { Edit, Eye, MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Customer } from "../types";

function getInitials(name: string) {
  return name
    .split(" ")
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

interface CustomerTableProps {
  customers: Customer[];
  onView: (customer: Customer) => void;
  onEdit: (customer: Customer) => void;
  onDelete: (customer: Customer) => void;
}

export function CustomerTable({
  customers,
  onView,
  onEdit,
  onDelete,
}: CustomerTableProps) {
  return (
    <div className="surface-card overflow-hidden rounded-2xl">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
            <TableHead className="px-5">Cliente</TableHead>
            <TableHead className="px-5">Documento</TableHead>
            <TableHead className="px-5">Teléfono</TableHead>
            <TableHead className="px-5">Correo</TableHead>
            <TableHead className="px-5">Ubicación</TableHead>
            <TableHead className="w-12 px-5 text-right">
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.map((customer) => (
            <TableRow key={customer.id}>
              <TableCell className="px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar className="h-8 w-8 ring-1 ring-sky-200">
                    <AvatarFallback className="bg-gradient-to-br from-sky-50 to-sky-100 text-[11px] font-semibold text-sky-700">
                      {getInitials(customer.fullName || "?")}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate text-sm font-semibold text-slate-900">
                    {customer.fullName || "Sin nombre"}
                  </span>
                </div>
              </TableCell>
              <TableCell className="px-5 py-3.5 text-sm text-slate-600">
                <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700 mr-1.5">
                  {customer.documentType || "—"}
                </span>
                <span className="tabular-nums">{customer.documentNumber || "Sin documento"}</span>
              </TableCell>
              <TableCell className="px-5 py-3.5 text-sm tabular-nums text-slate-700">
                {customer.phoneNumber || "Sin teléfono"}
              </TableCell>
              <TableCell className="max-w-48 truncate px-5 py-3.5 text-sm text-slate-600">
                {customer.email || "Sin correo"}
              </TableCell>
              <TableCell className="px-5 py-3.5 text-sm text-slate-600">
                {[customer.municipality, customer.department]
                  .filter(Boolean)
                  .join(", ") || "Sin ubicación"}
              </TableCell>
              <TableCell className="px-5 py-3.5 text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      aria-label={`Acciones de ${customer.fullName}`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem onClick={() => onView(customer)}>
                      <Eye className="h-4 w-4" />
                      Ver detalle
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onEdit(customer)}>
                      <Edit className="h-4 w-4" />
                      Editar
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-rose-600 focus:text-rose-700 focus:bg-rose-50"
                      onClick={() => onDelete(customer)}
                    >
                      <Trash2 className="h-4 w-4" />
                      Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
