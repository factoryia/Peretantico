import { cn } from "@/lib/utils";
import { Layers, SlidersHorizontal, Calendar, MessageCircle } from "lucide-react";

interface ConfigSidebarProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
}

const menuItems = [
  {
    id: "servicios",
    title: "Servicios",
    description: "Administrar tipos de servicios",
    icon: Layers,
  },
  {
    id: "fechas",
    title: "Fechas especiales",
    description: "Gestionar fechas para notificaciones",
    icon: Calendar,
  },
  {
    id: "whatsapp",
    title: "WhatsApp",
    description: "Número y llave de YCloud",
    icon: MessageCircle,
  },
];

export function ConfigSidebar({
  activeSection,
  onSectionChange,
}: ConfigSidebarProps & { open?: boolean; onClose?: () => void }) {
  return (
    <aside className="w-72 shrink-0 border-r border-slate-200/80 bg-white p-4 h-full">
      <div className="mb-4 flex items-center gap-2.5 px-2 pt-1">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700 ring-1 ring-sky-200/70">
          <SlidersHorizontal className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Preferencias</h2>
          <p className="text-[11px] text-slate-500">Ajustes del sistema</p>
        </div>
      </div>

      <nav className="space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;

          return (
            <button
              key={item.id}
              type="button"
              className={cn(
                "w-full rounded-xl p-3 text-left transition-all duration-200 cursor-pointer border",
                isActive
                  ? "border-sky-200 bg-gradient-to-r from-sky-50 via-sky-50/60 to-white text-slate-900 shadow-xs"
                  : "border-transparent bg-transparent text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
              )}
              onClick={() => onSectionChange(item.id)}
            >
              <div className="flex items-start gap-3 w-full">
                <div
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                    isActive
                      ? "bg-sky-100 text-sky-700 ring-1 ring-sky-200"
                      : "bg-slate-100 text-slate-500"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm leading-tight">
                    {item.title}
                  </div>
                  <p
                    className={cn(
                      "mt-1 text-xs leading-relaxed",
                      isActive ? "text-sky-700/80" : "text-slate-500"
                    )}
                  >
                    {item.description}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
