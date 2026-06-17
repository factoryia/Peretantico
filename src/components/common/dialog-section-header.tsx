import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface DialogSectionHeaderProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  className?: string;
}

export function DialogSectionHeader({
  icon: Icon,
  title,
  description,
  className,
}: DialogSectionHeaderProps) {
  return (
    <div className={cn("mb-4 flex items-start gap-2.5 border-b border-gray-100 pb-3", className)}>
      {Icon ? <Icon className="mt-0.5 size-5 shrink-0 text-primary" /> : null}
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
          {title}
        </h3>
        {description ? (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        ) : null}
      </div>
    </div>
  );
}
