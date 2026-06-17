import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface DetailSectionCardProps {
  title: string;
  icon?: LucideIcon | ReactNode;
  children: ReactNode;
  className?: string;
  variant?: "default" | "muted";
}

export function DetailSectionCard({
  title,
  icon: Icon,
  children,
  className,
  variant = "default",
}: DetailSectionCardProps) {
  return (
    <section
      className={cn(
        "rounded-xl border border-slate-200 bg-white p-5 shadow-sm",
        variant === "muted" && "bg-slate-50/80",
        className
      )}
    >
      <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
        {Icon ? (
          typeof Icon === "function" ? (
            <Icon className="size-5 text-blue-600" />
          ) : (
            Icon
          )
        ) : null}
        <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
          {title}
        </h3>
      </div>
      {children}
    </section>
  );
}
