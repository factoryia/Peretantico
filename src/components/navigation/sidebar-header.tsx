import { Separator } from "@/components/ui/separator";
import { useSidebar } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ChevronsLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarHeaderProps {
  title: string;
  subtitle?: string;
}

export function SidebarHeader({ title, subtitle }: SidebarHeaderProps) {
  const { open, toggleSidebar } = useSidebar();

  return (
    <header className="sticky top-0 z-20 w-full bg-white/85 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between h-16 px-4 lg:px-6 shrink-0 gap-3 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.08)]">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="h-8 w-8 rounded-lg border border-slate-200/80 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          <ChevronsLeft
            className={cn(
              "h-4 w-4 transition-transform duration-200",
              !open && "rotate-180"
            )}
          />
          <span className="sr-only">Toggle Sidebar</span>
        </Button>
        <Separator orientation="vertical" className="h-5 bg-slate-200" />
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold leading-none text-slate-900 tracking-tight">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-1 truncate text-xs text-slate-500">{subtitle}</p>
          ) : null}
        </div>
      </div>

      <div className="hidden sm:flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Sistema activo
      </div>
    </header>
  );
}
