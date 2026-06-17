import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DialogSectionTitleProps {
  children: ReactNode;
  className?: string;
  description?: string;
}

export function DialogSectionTitle({
  children,
  className,
  description,
}: DialogSectionTitleProps) {
  return (
    <div className={cn("space-y-1", className)}>
      <h3 className="rounded-r-xl border-l-4 border-primary bg-primary/5 px-3 py-2 text-sm font-semibold text-primary">
        {children}
      </h3>
      {description ? (
        <p className="text-xs text-muted-foreground pl-1">{description}</p>
      ) : null}
    </div>
  );
}
