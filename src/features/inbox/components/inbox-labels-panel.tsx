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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { MoreHorizontal, Palette, Pencil, Plus, Tag, Trash2 } from "lucide-react";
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
  const [open, setOpen] = useState(false);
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

  const activeLabel = labels.find((label) => label.name === activeLabelFilter);
  const isFiltered = activeLabelFilter !== "all";

  const openEdit = (label: InboxLabelRow) => {
    setOpen(false);
    setEditDialog(label);
    setEditName(label.name);
  };

  const openColor = (label: InboxLabelRow) => {
    setOpen(false);
    setColorDialog(label);
    setSelectedColor(label.color ?? defaultLabelColor(label.name));
  };

  const selectLabel = (label: string) => {
    onSelectLabel(label);
    setOpen(false);
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn(
              "h-8 w-full justify-start gap-1.5 rounded-lg px-2.5 text-xs font-medium",
              isFiltered && "border-primary/30 bg-primary/5 text-primary"
            )}
            aria-label="Filtrar por etiqueta"
          >
            <Tag className="h-3.5 w-3.5" />
            <span className="max-w-[110px] truncate">
              {activeLabel?.name ?? "Etiquetas"}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 rounded-xl p-0 shadow-md">
          <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
            <div>
              <p className="text-sm font-medium">Etiquetas</p>
              <p className="text-xs text-muted-foreground">
                Filtra o crea una nueva
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 rounded-lg"
              onClick={() => setShowCreate((value) => !value)}
            >
              <Plus className="h-3.5 w-3.5" />
              Nueva
            </Button>
          </div>

          {labels.length > 6 ? (
            <div className="border-b border-border px-3 py-2">
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar etiqueta"
                className="h-8 rounded-lg text-sm"
              />
            </div>
          ) : null}

          {showCreate ? (
            <div className="space-y-2.5 border-b border-border px-3 py-3">
              <Input
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="Nombre de la etiqueta"
                className="h-8 rounded-lg text-sm"
                autoFocus
              />
              <div className="flex flex-wrap gap-2">
                {LABEL_COLOR_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-label={`Color ${option.id}`}
                    className={cn(
                      "h-5 w-5 rounded-full border transition-colors",
                      option.swatch,
                      newColor === option.className
                        ? "border-foreground ring-2 ring-ring/40"
                        : "border-transparent"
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
                  className="h-8"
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
                  className="h-8"
                  onClick={() => {
                    void onCreateLabel(newName, newColor).then((ok) => {
                      if (ok) {
                        setNewName("");
                        setShowCreate(false);
                      }
                    });
                  }}
                >
                  Crear
                </Button>
              </div>
            </div>
          ) : null}

          <div className="max-h-64 overflow-y-auto p-1.5">
            <button
              type="button"
              onClick={() => selectLabel("all")}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                !isFiltered ? "bg-accent text-foreground" : "hover:bg-muted"
              )}
            >
              <span>Todas</span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {totalConversations}
              </span>
            </button>

            {filteredLabels.map((label) => (
              <div
                key={label._id}
                className={cn(
                  "group flex items-center gap-1 rounded-lg px-1 py-0.5",
                  activeLabelFilter === label.name && "bg-accent"
                )}
              >
                <button
                  type="button"
                  onClick={() => selectLabel(label.name)}
                  className="flex min-w-0 flex-1 items-center gap-2 px-1.5 py-1.5 text-left"
                >
                  <span
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      labelSwatchClass(label.name, label.color)
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {label.name}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {label.conversationCount ?? 0}
                  </span>
                </button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                    >
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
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
              <p className="px-2 py-6 text-center text-xs text-muted-foreground">
                {search.trim()
                  ? "Ninguna etiqueta coincide."
                  : "Aún no hay etiquetas."}
              </p>
            ) : null}
          </div>
        </PopoverContent>
      </Popover>

      <Dialog open={!!editDialog} onOpenChange={(next) => !next && setEditDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar etiqueta</DialogTitle>
            <DialogDescription>Cambia el nombre de esta etiqueta.</DialogDescription>
          </DialogHeader>
          <Input
            value={editName}
            onChange={(event) => setEditName(event.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialog(null)}>
              Cancelar
            </Button>
            <Button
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

      <Dialog open={!!colorDialog} onOpenChange={(next) => !next && setColorDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cambiar color</DialogTitle>
            <DialogDescription>Elige el color de esta etiqueta.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-3 py-1">
            {LABEL_COLOR_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-label={`Color ${option.id}`}
                className={cn(
                  "h-7 w-7 rounded-full border-2 transition-colors",
                  option.swatch,
                  selectedColor === option.className
                    ? "border-foreground"
                    : "border-transparent"
                )}
                onClick={() => setSelectedColor(option.className)}
              />
            ))}
          </div>
          {colorDialog ? (
            <div className="rounded-lg border border-border px-3 py-2 text-sm">
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-medium",
                  labelChipClass(colorDialog.name, selectedColor)
                )}
              >
                {colorDialog.name}
              </span>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setColorDialog(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                if (!colorDialog) return;
                void onUpdateLabel({
                  id: colorDialog._id as Id<"inboxLabels">,
                  color: selectedColor,
                }).then(() => setColorDialog(null));
              }}
            >
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
