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
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Cliente
            </TableHead>
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Documento
            </TableHead>
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Teléfono
            </TableHead>
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Correo
            </TableHead>
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Ubicación
            </TableHead>
            <TableHead className="w-12 px-4 text-right text-xs font-medium text-muted-foreground">
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.map((customer) => (
            <TableRow key={customer.id}>
              <TableCell className="px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-[11px] font-medium text-primary-foreground">
                      {getInitials(customer.fullName || "?")}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate text-sm font-medium">
                    {customer.fullName || "Sin nombre"}
                  </span>
                </div>
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">
                  {customer.documentType || "—"}
                </span>{" "}
                {customer.documentNumber || "Sin documento"}
              </TableCell>
              <TableCell className="px-4 py-3 text-sm tabular-nums text-muted-foreground">
                {customer.phoneNumber || "Sin teléfono"}
              </TableCell>
              <TableCell className="max-w-48 truncate px-4 py-3 text-sm text-muted-foreground">
                {customer.email || "Sin correo"}
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                {[customer.municipality, customer.department]
                  .filter(Boolean)
                  .join(", ") || "Sin ubicación"}
              </TableCell>
              <TableCell className="px-4 py-3 text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground"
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
                      className="text-destructive focus:text-destructive"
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
