"use client";

import { Edit, Key, MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import type { AuthUser } from "../types";
import { UserRoleBadge } from "./user-role-badge";

function getInitials(name: string) {
  return name
    .split(" ")
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

interface UserTableProps {
  users: AuthUser[];
  onEdit: (user: AuthUser) => void;
  onDelete: (user: AuthUser) => void;
  onChangePassword: (user: AuthUser) => void;
}

export function UserTable({
  users,
  onEdit,
  onDelete,
  onChangePassword,
}: UserTableProps) {
  return (
    <div className="surface-card overflow-hidden rounded-2xl">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
            <TableHead className="px-5">Usuario</TableHead>
            <TableHead className="px-5">Rol</TableHead>
            <TableHead className="px-5">Correo</TableHead>
            <TableHead className="px-5">Creado</TableHead>
            <TableHead className="w-12 px-5 text-right">
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell className="px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar className="h-8 w-8 ring-1 ring-sky-200">
                    <AvatarImage src={user.image} alt={user.name} />
                    <AvatarFallback className="bg-gradient-to-br from-sky-50 to-sky-100 text-[11px] font-semibold text-sky-700">
                      {getInitials(user.name || "?")}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate text-sm font-semibold text-slate-900">
                    {user.name || "Sin nombre"}
                  </span>
                </div>
              </TableCell>
              <TableCell className="px-5 py-3.5">
                <UserRoleBadge role={user.role} />
              </TableCell>
              <TableCell className="px-5 py-3.5 text-sm text-slate-700">
                {user.email || "Sin correo"}
              </TableCell>
              <TableCell className="px-5 py-3.5 text-sm tabular-nums text-slate-500">
                {formatDate(user.createdAt)}
              </TableCell>
              <TableCell className="px-5 py-3.5 text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      aria-label={`Acciones de ${user.name}`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={() => onEdit(user)}>
                      <Edit className="h-4 w-4" />
                      Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onChangePassword(user)}>
                      <Key className="h-4 w-4" />
                      Cambiar contraseña
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-rose-600 focus:text-rose-700 focus:bg-rose-50"
                      onClick={() => onDelete(user)}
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
