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
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Usuario
            </TableHead>
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Rol
            </TableHead>
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Correo
            </TableHead>
            <TableHead className="px-4 text-xs font-medium text-muted-foreground">
              Creado
            </TableHead>
            <TableHead className="w-12 px-4 text-right text-xs font-medium text-muted-foreground">
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell className="px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.image} alt={user.name} />
                    <AvatarFallback className="bg-primary text-[11px] font-medium text-primary-foreground">
                      {getInitials(user.name || "?")}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate text-sm font-medium">
                    {user.name || "Sin nombre"}
                  </span>
                </div>
              </TableCell>
              <TableCell className="px-4 py-3">
                <UserRoleBadge role={user.role} />
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                {user.email || "Sin correo"}
              </TableCell>
              <TableCell className="px-4 py-3 text-sm tabular-nums text-muted-foreground">
                {formatDate(user.createdAt)}
              </TableCell>
              <TableCell className="px-4 py-3 text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground"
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
                      className="text-destructive focus:text-destructive"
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
