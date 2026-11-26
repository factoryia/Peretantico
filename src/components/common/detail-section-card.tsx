import { isValidElement, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface DetailSectionCardProps {
  title: string;
  icon?: LucideIcon | ReactNode;
  children: ReactNode;
  className?: string;
  variant?: "default" | "muted";
}

function DetailSectionIcon({ icon: Icon }: { icon: LucideIcon | ReactNode }) {
  if (isValidElement(Icon)) {
    return Icon;
  }

  if (Icon) {
    const Component = Icon as LucideIcon;
    return <Component className="size-4 text-sky-600" />;
  }

  return null;
}

export function DetailSectionCard({
  title,
  icon,
  children,
  className,
  variant = "default",
}: DetailSectionCardProps) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs",
        variant === "muted" && "bg-slate-50/80",
        className
      )}
    >
      <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
        {icon ? <DetailSectionIcon icon={icon} /> : null}
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {title}
        </h3>
      </div>
      {children}
    </section>
  );
}
