"use client";

import { Plus, Users as UsersIcon, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useTransition } from "react";
import { SidebarHeader } from "@/components/navigation/sidebar-header";
import { useUsersQuery, useUserMutations } from "../hooks/use-users";
import { UserCard } from "../components/user-card";
import { UserTable } from "../components/user-table";
import { UserDialog } from "../components/user-dialog";
import { ChangePasswordDialog } from "../components/change-password-dialog";
import { UserSkeleton } from "../components/user-skeleton";
import type { AuthUser } from "../types";
import { AlertModal } from "@/components/common/alert-modal";

export function UsersPage() {
  const [isPending, startTransition] = useTransition();
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AuthUser | null>(null);
  const [userIdToDelete, setUserIdToDelete] = useState<string | null>(null);

  const { data: users, isLoading } = useUsersQuery();
  const { deleteMutation } = useUserMutations();

  const handleEdit = (user: AuthUser) => {
    setSelectedUser(user);
    setIsDialogOpen(true);
  };

  const handleChangePassword = (user: AuthUser) => {
    setSelectedUser(user);
    setIsPasswordDialogOpen(true);
  };

  const handleDeleteClick = (user: AuthUser) => {
    setUserIdToDelete(user.id);
    setIsAlertOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (userIdToDelete) {
      startTransition(async () => {
        await deleteMutation.mutateAsync(userIdToDelete);
        setIsAlertOpen(false);
        setUserIdToDelete(null);
      });
    }
  };

  const filteredUsers = users?.filter(
    (user) =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openCreate = () => {
    setSelectedUser(null);
    setIsDialogOpen(true);
  };

  return (
    <>
      <AlertModal
        description="Esta acción no se puede deshacer. Se eliminará permanentemente el usuario seleccionado y todo su contenido asociado."
        isSubmitting={isPending}
        open={isAlertOpen}
        onSubmit={handleDeleteConfirm}
        onOpenChange={(open) => {
          setIsAlertOpen(open);
          if (!open) setUserIdToDelete(null);
        }}
      />

      <div className="flex h-dvh flex-col">
        <SidebarHeader
          title="Gestión de usuarios"
          subtitle="Administra cuentas de acceso, roles y contraseñas del equipo"
        />
        <div className="flex-1 overflow-y-auto ambient-canvas pb-20">
          <div className="mx-auto max-w-[1440px] space-y-6 p-4 md:p-6">
            <section className="surface-card rounded-2xl overflow-hidden">
              <div className="flex flex-col gap-4 border-b border-slate-200/80 bg-gradient-to-r from-sky-50/70 via-white to-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200/70">
                    <UsersIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-base font-semibold tracking-tight text-slate-900">
                        Usuarios del sistema
                      </h2>
                      {!isLoading && (
                        <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-sky-700">
                          {users?.length || 0}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isLoading
                        ? "Cargando..."
                        : `${users?.length || 0} usuario${users?.length === 1 ? "" : "s"} registrado${users?.length === 1 ? "" : "s"}`}
                    </p>
                  </div>
                </div>
                <Button onClick={openCreate} size="sm" className="h-9 w-full sm:w-auto px-4">
                  <Plus className="h-4 w-4" />
                  Nuevo usuario
                </Button>
              </div>

              <div className="p-5">
                <div className="relative max-w-md group">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-sky-600 transition-colors" />
                  <Input
                    placeholder="Buscar por nombre o email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="h-10 pl-9"
                    aria-label="Buscar usuario"
                  />
                  {searchTerm ? (
                    <button
                      type="button"
                      onClick={() => setSearchTerm("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Limpiar búsqueda"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </div>
            </section>

            {isLoading ? (
              <UserSkeleton />
            ) : filteredUsers && filteredUsers.length > 0 ? (
              <>
                <div className="hidden md:block">
                  <UserTable
                    users={filteredUsers}
                    onEdit={handleEdit}
                    onDelete={handleDeleteClick}
                    onChangePassword={handleChangePassword}
                  />
                </div>
                <div className="grid gap-4 md:hidden">
                  {filteredUsers.map((user, index) => (
                    <UserCard
                      key={user.id}
                      user={user}
                      index={index}
                      onEdit={handleEdit}
                      onDelete={handleDeleteClick}
                      onChangePassword={handleChangePassword}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="surface-card rounded-2xl border-dashed py-16 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 ring-1 ring-sky-200/70">
                  <UsersIcon className="h-5 w-5 text-sky-600" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900">No se encontraron usuarios</h3>
                <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">
                  {searchTerm
                    ? "No hay usuarios que coincidan con tu búsqueda."
                    : "Aún no hay usuarios registrados en el sistema."}
                </p>
                {searchTerm ? (
                  <Button
                    variant="link"
                    onClick={() => setSearchTerm("")}
                    className="mt-2"
                  >
                    Limpiar búsqueda
                  </Button>
                ) : (
                  <Button onClick={openCreate} size="sm" className="mt-4">
                    <Plus className="h-4 w-4" />
                    Nuevo usuario
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <UserDialog
        open={isDialogOpen}
        onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) setSelectedUser(null);
        }}
        user={selectedUser}
      />

      <ChangePasswordDialog
        open={isPasswordDialogOpen}
        onOpenChange={(open) => {
          setIsPasswordDialogOpen(open);
          if (!open) setSelectedUser(null);
        }}
        user={selectedUser}
      />
    </>
  );
}
