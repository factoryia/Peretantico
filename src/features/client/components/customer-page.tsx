"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Search, Users, X } from "lucide-react";
import { type Customer, type FormMode } from "../types";
import { CustomerTable } from "./customer-table";
import { CustomerFormDialog } from "./customer-dialog";
import { AlertModal } from "@/components/common/alert-modal";
import { toast } from "sonner";
import { Paginator } from "@/components/common/paginator";
import { CustomerTableSkeleton } from "./skeletons/customer-skeleton";
import { departamento } from "../constants/colombia";
import { fetchDocumentTypeTaxonomy } from "../utils/customer";

function normalizeForSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const DOCUMENT_TYPES = fetchDocumentTypeTaxonomy();

export default function CustomerManagementPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentCustomer, setCurrentCustomer] = useState<Customer | undefined>(
    undefined
  );
  const [formMode, setFormMode] = useState<FormMode>("create");
  const [search, setSearch] = useState("");
  const [documentType, setDocumentType] = useState("all");
  const [department, setDepartment] = useState("all");
  const [municipality, setMunicipality] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [documentTypeOptions, setDocumentTypeOptions] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [isPending, startTransition] = useTransition();
  const removeCustomer = useMutation(api.profiles.remove);

  useEffect(() => {
    void DOCUMENT_TYPES.then(setDocumentTypeOptions);
  }, []);

  const profiles = useQuery(api.profiles.list, { customersOnly: true });
  const isLoadingCustomers = profiles === undefined;

  const municipalities = useMemo(
    () =>
      departamento.find((item) => item.departamento === department)?.ciudades ??
      [],
    [department]
  );

  const filteredCustomers = useMemo(() => {
    if (!profiles) return [];
    const term = normalizeForSearch(search);
    return profiles
      .slice()
      .sort((a, b) => (b._creationTime ?? 0) - (a._creationTime ?? 0))
      .filter((profile) => {
        if (documentType !== "all" && profile.documentType !== documentType) {
          return false;
        }
        if (department !== "all" && profile.department !== department) {
          return false;
        }
        if (municipality !== "all" && profile.municipality !== municipality) {
          return false;
        }
        if (!term) return true;
        return (
          normalizeForSearch(profile.fullName).includes(term) ||
          normalizeForSearch(profile.documentNumber ?? "").includes(term) ||
          normalizeForSearch(profile.phoneNumber ?? "").includes(term) ||
          normalizeForSearch(profile.email ?? "").includes(term)
        );
      });
  }, [profiles, search, documentType, department, municipality]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, documentType, department, municipality, pageSize]);

  const totalCount = filteredCustomers.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const customers: Customer[] = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredCustomers.slice(start, start + pageSize).map((profile) => ({
      id: profile._id,
      fullName: profile.fullName,
      documentType: profile.documentType,
      documentNumber: profile.documentNumber,
      phoneNumber: profile.phoneNumber,
      email: profile.email || "",
      department: profile.department || "",
      municipality: profile.municipality || "",
      address: profile.address || "",
      photo_document: null,
      attachments: [],
    }));
  }, [filteredCustomers, safePage, pageSize]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    documentType !== "all" ||
    department !== "all" ||
    municipality !== "all";

  const handleCreateClick = () => {
    setCurrentCustomer(undefined);
    setFormMode("create");
    setIsModalOpen(true);
  };

  const handleViewClick = (customer: Customer) => {
    setCurrentCustomer(customer);
    setFormMode("view");
    setIsModalOpen(true);
  };

  const handleEditClick = (customer: Customer) => {
    setCurrentCustomer(customer);
    setFormMode("edit");
    setIsModalOpen(true);
  };

  const handleDeleteClick = (customer: Customer) => {
    setCustomerToDelete(customer);
  };

  const handleConfirmDelete = () => {
    if (!customerToDelete) return;
    startTransition(async () => {
      try {
        await removeCustomer({ id: customerToDelete.id as Id<"profiles"> });
        toast.success("Cliente eliminado");
        if (currentCustomer?.id === customerToDelete.id) {
          setIsModalOpen(false);
          setCurrentCustomer(undefined);
        }
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "No se pudo eliminar el cliente"
        );
      } finally {
        setCustomerToDelete(null);
      }
    });
  };

  const clearFilters = () => {
    setSearch("");
    setDocumentType("all");
    setDepartment("all");
    setMunicipality("all");
  };

  return (
    <>
      <AlertModal
        open={customerToDelete !== null}
        isSubmitting={isPending}
        description={
          customerToDelete
            ? `Se eliminará por completo a ${customerToDelete.fullName || "este cliente"}: perfil, solicitudes, chat de WhatsApp y datos del bot. Esta acción no se puede deshacer.`
            : "Se eliminará el cliente seleccionado."
        }
        onSubmit={handleConfirmDelete}
        onOpenChange={(open) => {
          if (!open && !isPending) setCustomerToDelete(null);
        }}
      />
      <div className="space-y-6">
        {/* Filter & Header Card */}
        <section className="surface-card rounded-2xl overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-slate-200/80 bg-gradient-to-r from-sky-50/70 via-white to-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200/70">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-semibold tracking-tight text-slate-900">
                    Directorio de Clientes
                  </h2>
                  {!isLoadingCustomers && (
                    <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-sky-700">
                      {totalCount}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isLoadingCustomers
                    ? "Cargando solicitantes..."
                    : `${totalCount} solicitante${totalCount === 1 ? "" : "s"} del servicio`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {hasActiveFilters ? (
                <Button variant="outline" size="sm" className="h-9" onClick={clearFilters}>
                  <X className="h-3.5 w-3.5" />
                  Limpiar
                </Button>
              ) : null}
              <Button onClick={handleCreateClick} size="sm" className="h-9 w-full sm:w-auto px-4">
                <Plus className="h-4 w-4" />
                Nuevo cliente
              </Button>
            </div>
          </div>

          <div className="p-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative group">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-sky-600 transition-colors" />
                <Input
                  placeholder="Nombre, documento, teléfono o correo"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="h-10 pl-9"
                  aria-label="Buscar cliente"
                />
              </div>
              <Select value={documentType} onValueChange={setDocumentType}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Tipo de documento" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los documentos</SelectItem>
                  {documentTypeOptions.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={department}
                onValueChange={(value) => {
                  setDepartment(value);
                  setMunicipality("all");
                }}
              >
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Departamento" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los departamentos</SelectItem>
                  {departamento.map((item) => (
                    <SelectItem key={item.id} value={item.departamento}>
                      {item.departamento}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={municipality}
                onValueChange={setMunicipality}
                disabled={department === "all"}
              >
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Municipio" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los municipios</SelectItem>
                  {municipalities.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>

        {isLoadingCustomers ? (
          <CustomerTableSkeleton />
        ) : customers.length > 0 ? (
          <div className="space-y-4">
            <CustomerTable
              customers={customers}
              onView={handleViewClick}
              onEdit={handleEditClick}
              onDelete={handleDeleteClick}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Mostrando {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, totalCount)} de {totalCount}{" "}
                cliente{totalCount === 1 ? "" : "s"}
              </span>
            </div>
            <Paginator
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
            />
          </div>
        ) : (
          <div className="surface-card rounded-2xl border-dashed py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 ring-1 ring-sky-200/70">
              <Users className="h-5 w-5 text-sky-600" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">No se encontraron clientes</h3>
            <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">
              {hasActiveFilters
                ? "Ningún cliente coincide con los filtros actuales."
                : "Aún no hay clientes registrados."}
            </p>
            {hasActiveFilters ? (
              <Button variant="link" onClick={clearFilters} className="mt-2">
                Limpiar filtros
              </Button>
            ) : (
              <Button onClick={handleCreateClick} size="sm" className="mt-4">
                <Plus className="h-4 w-4" />
                Nuevo cliente
              </Button>
            )}
          </div>
        )}
      </div>

      <CustomerFormDialog
        isOpen={isModalOpen}
        onOpenChange={setIsModalOpen}
        customer={currentCustomer}
        mode={formMode}
        onCancel={() => setIsModalOpen(false)}
      />
    </>
  );
}
