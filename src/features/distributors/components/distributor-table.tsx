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
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Repartidor
            </TableHead>
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Documento
            </TableHead>
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Teléfono
            </TableHead>
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Cobertura
            </TableHead>
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Transporte
            </TableHead>
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Estado
            </TableHead>
            <TableHead className="w-12 px-4 text-right text-xs font-medium text-muted-foreground">
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {distributors.map((distributor) => (
            <TableRow key={distributor.id}>
              <TableCell className="px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-[11px] font-medium text-primary-foreground">
                      {getInitials(distributor.title || "?")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {distributor.title || "Sin nombre"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {distributor.email || "Sin correo"}
                    </p>
                  </div>
                </div>
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                {distributor.documentNumber || "—"}
              </TableCell>
              <TableCell className="px-4 py-3 text-sm tabular-nums text-muted-foreground">
                {distributor.phoneNumber || "—"}
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                {distributor.coverageArea?.name || "—"}
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                {distributor.transportationType?.name || "—"}
              </TableCell>
              <TableCell className="px-4 py-3">
                <span
                  className={
                    distributor.currentAvailability
                      ? "text-xs font-medium text-emerald-700"
                      : "text-xs font-medium text-muted-foreground"
                  }
                >
                  {distributor.currentAvailability ? "Disponible" : "No disponible"}
                </span>
              </TableCell>
              <TableCell className="px-4 py-3 text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground"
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
                      className="text-destructive focus:text-destructive"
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
