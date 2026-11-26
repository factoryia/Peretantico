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
import type { Distributor } from "../types/distributors";

function getInitials(name: string) {
  return name
    .split(" ")
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

interface DistributorTableProps {
  distributors: Distributor[];
  onView: (distributor: Distributor) => void;
  onEdit: (distributor: Distributor) => void;
  onDelete: (distributor: Distributor) => void;
}

export function DistributorTable({
  distributors,
  onView,
  onEdit,
  onDelete,
}: DistributorTableProps) {
  return (
    <div className="surface-card overflow-hidden rounded-2xl">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
            <TableHead className="px-5">Repartidor</TableHead>
            <TableHead className="px-5">Documento</TableHead>
            <TableHead className="px-5">Teléfono</TableHead>
            <TableHead className="px-5">Cobertura</TableHead>
            <TableHead className="px-5">Transporte</TableHead>
            <TableHead className="px-5">Estado</TableHead>
            <TableHead className="w-12 px-5 text-right">
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {distributors.map((distributor) => (
            <TableRow key={distributor.id}>
              <TableCell className="px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar className="h-9 w-9 ring-1 ring-sky-200">
                    <AvatarFallback className="bg-gradient-to-br from-sky-50 to-sky-100 text-[11px] font-semibold text-sky-700">
                      {getInitials(distributor.title || "?")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {distributor.title || "Sin nombre"}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {distributor.email || "Sin correo"}
                    </p>
                  </div>
                </div>
              </TableCell>
              <TableCell className="px-5 py-3.5 text-sm tabular-nums text-slate-700">
                {distributor.documentNumber || "—"}
              </TableCell>
              <TableCell className="px-5 py-3.5 text-sm tabular-nums text-slate-700">
                {distributor.phoneNumber || "—"}
              </TableCell>
              <TableCell className="px-5 py-3.5 text-sm text-slate-700">
                {distributor.coverageArea?.name ? (
                  <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {distributor.coverageArea.name}
                  </span>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell className="px-5 py-3.5 text-sm text-slate-600">
                {distributor.transportationType?.name || "—"}
              </TableCell>
              <TableCell className="px-5 py-3.5">
                <span
                  className={
                    distributor.currentAvailability
                      ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                      : "inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600"
                  }
                >
                  <span
                    className={
                      distributor.currentAvailability
                        ? "h-1.5 w-1.5 rounded-full bg-emerald-500"
                        : "h-1.5 w-1.5 rounded-full bg-slate-400"
                    }
                  />
                  {distributor.currentAvailability ? "Disponible" : "No disponible"}
                </span>
              </TableCell>
              <TableCell className="px-5 py-3.5 text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      aria-label={`Acciones de ${distributor.title}`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem onClick={() => onView(distributor)}>
                      <Eye className="h-4 w-4" />
                      Ver detalle
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onEdit(distributor)}>
                      <Edit className="h-4 w-4" />
                      Editar
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-rose-600 focus:text-rose-700 focus:bg-rose-50"
                      onClick={() => onDelete(distributor)}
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
