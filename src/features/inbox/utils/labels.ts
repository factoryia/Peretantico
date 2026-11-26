export const LABEL_COLOR_OPTIONS = [
  { id: "sky", swatch: "bg-sky-500", className: "bg-sky-50 text-sky-700 border-sky-200" },
  { id: "violet", swatch: "bg-violet-500", className: "bg-violet-50 text-violet-700 border-violet-200" },
  { id: "emerald", swatch: "bg-emerald-500", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { id: "amber", swatch: "bg-amber-500", className: "bg-amber-50 text-amber-700 border-amber-200" },
  { id: "rose", swatch: "bg-rose-500", className: "bg-rose-50 text-rose-700 border-rose-200" },
  { id: "indigo", swatch: "bg-indigo-500", className: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { id: "orange", swatch: "bg-orange-500", className: "bg-orange-50 text-orange-700 border-orange-200" },
  { id: "teal", swatch: "bg-teal-500", className: "bg-teal-50 text-teal-700 border-teal-200" },
] as const;

const LABEL_COLORS = LABEL_COLOR_OPTIONS.map((option) => option.className);

export function labelChipClass(name: string, color?: string | null): string {
  if (color) return color.startsWith("border") ? color : `border ${color}`;
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash + name.charCodeAt(i) * (i + 1)) % LABEL_COLORS.length;
  }
  return `border ${LABEL_COLORS[hash]}`;
}

export function labelSwatchClass(name: string, color?: string | null): string {
  if (color) {
    const match = LABEL_COLOR_OPTIONS.find((option) => option.className === color);
    return match?.swatch ?? "bg-primary";
  }
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash + name.charCodeAt(i) * (i + 1)) % LABEL_COLOR_OPTIONS.length;
  }
  return LABEL_COLOR_OPTIONS[hash]?.swatch ?? "bg-primary";
}

export function defaultLabelColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash + name.charCodeAt(i) * (i + 1)) % LABEL_COLOR_OPTIONS.length;
  }
  return LABEL_COLOR_OPTIONS[hash]?.className ?? LABEL_COLOR_OPTIONS[0].className;
}

export const PIPELINE_STAGE_META = {
  visitante: { label: "Sin solicitud", className: "bg-slate-100 text-slate-600" },
  en_proceso: { label: "En proceso", className: "bg-sky-50 text-sky-700" },
  solicitud: { label: "Con solicitud", className: "bg-emerald-50 text-emerald-700" },
} as const;
