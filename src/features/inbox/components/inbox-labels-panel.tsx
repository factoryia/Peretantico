"use client";

import { useMemo, useState } from "react";
import type { Id } from "@convex/_generated/dataModel";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MoreHorizontal, Palette, Pencil, Plus, Search, Tag, Trash2 } from "lucide-react";
import {
  LABEL_COLOR_OPTIONS,
  defaultLabelColor,
  labelChipClass,
  labelSwatchClass,
} from "../utils/labels";

export type InboxLabelRow = {
  _id: string;
  name: string;
  color?: string | null;
  conversationCount?: number;
};

interface InboxLabelsPanelProps {
  labels: InboxLabelRow[];
  activeLabelFilter: string;
  totalConversations: number;
  onSelectLabel: (label: string) => void;
  onCreateLabel: (name: string, color?: string) => Promise<boolean>;
  onUpdateLabel: (args: {
    id: Id<"inboxLabels">;
    name?: string;
    color?: string;
  }) => Promise<void>;
  onDeleteLabel: (id: Id<"inboxLabels">) => Promise<void>;
}

export function InboxLabelsPanel({
  labels,
  activeLabelFilter,
  totalConversations,
  onSelectLabel,
  onCreateLabel,
  onUpdateLabel,
  onDeleteLabel,
}: InboxLabelsPanelProps) {
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<string>(LABEL_COLOR_OPTIONS[0].className);
  const [editDialog, setEditDialog] = useState<InboxLabelRow | null>(null);
  const [editName, setEditName] = useState("");
  const [colorDialog, setColorDialog] = useState<InboxLabelRow | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>(LABEL_COLOR_OPTIONS[0].className);

  const filteredLabels = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return labels;
    return labels.filter((label) => label.name.toLowerCase().includes(query));
  }, [labels, search]);

  const openEdit = (label: InboxLabelRow) => {
    setEditDialog(label);
    setEditName(label.name);
  };

  const openColor = (label: InboxLabelRow) => {
    setColorDialog(label);
    setSelectedColor(label.color ?? defaultLabelColor(label.name));
  };

  return (
    <div className="rounded-2xl border border-primary/15 bg-white p-3 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-primary">
            <Tag className="h-3.5 w-3.5" />
            Etiquetas
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {labels.length} creada{labels.length === 1 ? "" : "s"} · selecciona para filtrar
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 rounded-xl border-primary/20 text-primary hover:bg-primary/5"
          onClick={() => setShowCreate((value) => !value)}
        >
          <Plus className="mr-1 h-3.5 w-3.5" />
          Nueva
        </Button>
      </div>

      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar etiqueta..."
          className="h-9 rounded-xl border-primary/10 bg-slate-50 pl-9 text-sm shadow-none"
        />
      </div>

      {showCreate ? (
        <div className="mb-3 space-y-2 rounded-2xl border border-primary/10 bg-primary/5 p-3">
          <Input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="Nombre de la etiqueta"
            className="h-9 rounded-xl bg-white text-sm"
            autoFocus
          />
          <div className="flex flex-wrap gap-2">
            {LABEL_COLOR_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-label={`Color ${option.id}`}
                className={cn(
                  "h-6 w-6 rounded-full border-2 transition-transform hover:scale-110",
                  option.swatch,
                  newColor === option.className ? "border-primary ring-2 ring-primary/30" : "border-white"
                )}
                onClick={() => setNewColor(option.className)}
              />
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-xl"
              onClick={() => {
                setShowCreate(false);
                setNewName("");
              }}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              className="rounded-xl"
              onClick={() => {
                void onCreateLabel(newName, newColor).then((ok) => {
                  if (ok) {
                    setNewName("");
                    setShowCreate(false);
                  }
                });
              }}
            >
              Crear etiqueta
            </Button>
          </div>
        </div>
      ) : null}

      <div className="max-h-52 space-y-1 overflow-y-auto pr-1">
        <button
          type="button"
          onClick={() => onSelectLabel("all")}
          className={cn(
            "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
            activeLabelFilter === "all"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "hover:bg-slate-50"
          )}
        >
          <span className="font-medium">Todas las conversaciones</span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-semibold",
              activeLabelFilter === "all" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
            )}
          >
            {totalConversations}
          </span>
        </button>

        {filteredLabels.map((label) => (
          <div
            key={label._id}
            className={cn(
              "group flex items-center gap-2 rounded-xl border px-2 py-1.5 transition-colors",
              activeLabelFilter === label.name
                ? "border-primary bg-primary/5 shadow-sm"
                : "border-transparent hover:border-primary/10 hover:bg-slate-50"
            )}
          >
            <button
              type="button"
              onClick={() => onSelectLabel(label.name)}
              className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left"
            >
              <span
                className={cn("h-2.5 w-2.5 shrink-0 rounded-full", labelSwatchClass(label.name, label.color))}
              />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-sm font-medium",
                  activeLabelFilter === label.name ? "text-primary" : "text-slate-700"
                )}
              >
                {label.name}
              </span>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                  activeLabelFilter === label.name
                    ? "bg-primary text-primary-foreground"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {label.conversationCount ?? 0}
              </span>
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0 rounded-xl opacity-70 group-hover:opacity-100"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-2xl">
                <DropdownMenuItem onClick={() => openEdit(label)}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Editar
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => openColor(label)}>
                  <Palette className="mr-2 h-4 w-4" />
                  Cambiar color
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => void onDeleteLabel(label._id as Id<"inboxLabels">)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Eliminar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ))}

        {filteredLabels.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-muted-foreground">
            {search.trim() ? "No hay etiquetas que coincidan con la búsqueda." : "Aún no hay etiquetas creadas."}
          </p>
        ) : null}
      </div>

      <Dialog open={!!editDialog} onOpenChange={(open) => !open && setEditDialog(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar etiqueta</DialogTitle>
          </DialogHeader>
          <Input
            value={editName}
            onChange={(event) => setEditName(event.target.value)}
            className="rounded-xl"
          />
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setEditDialog(null)}>
              Cancelar
            </Button>
            <Button
              className="rounded-xl"
              onClick={() => {
                if (!editDialog) return;
                void onUpdateLabel({
                  id: editDialog._id as Id<"inboxLabels">,
                  name: editName,
                }).then(() => setEditDialog(null));
              }}
            >
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!colorDialog} onOpenChange={(open) => !open && setColorDialog(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cambiar color</DialogTitle>
          </DialogHeader>
          <div className="flex flex-wrap gap-3 py-2">
            {LABEL_COLOR_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-label={`Color ${option.id}`}
                className={cn(
                  "h-8 w-8 rounded-full border-2 transition-transform hover:scale-110",
                  option.swatch,
                  selectedColor === option.className ? "border-primary ring-2 ring-primary/30" : "border-white"
                )}
                onClick={() => setSelectedColor(option.className)}
              />
            ))}
          </div>
          {colorDialog ? (
            <div className="rounded-xl border px-3 py-2 text-sm">
              <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", labelChipClass(colorDialog.name, selectedColor))}>
                {colorDialog.name}
              </span>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setColorDialog(null)}>
              Cancelar
            </Button>
            <Button
              className="rounded-xl"
              onClick={() => {
                if (!colorDialog) return;
                void onUpdateLabel({
                  id: colorDialog._id as Id<"inboxLabels">,
                  color: selectedColor,
                }).then(() => setColorDialog(null));
              }}
            >
              Guardar color
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
