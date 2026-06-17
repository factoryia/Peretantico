import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const sizeClasses = {
  sm: "sm:max-w-[500px]",
  md: "sm:max-w-[700px]",
  lg: "sm:max-w-[900px]",
  xl: "sm:max-w-[1100px]",
  full: "sm:max-w-[95vw]",
} as const;

export type FormDialogSize = keyof typeof sizeClasses;

interface FormDialogShellProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  icon?: LucideIcon;
  iconClassName?: string;
  size?: FormDialogSize;
  headerExtra?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  contentClassName?: string;
  bodyClassName?: string;
}

export function FormDialogShell({
  open,
  onOpenChange,
  title,
  description,
  icon: Icon,
  iconClassName = "bg-primary/10 text-primary",
  size = "lg",
  headerExtra,
  footer,
  children,
  contentClassName,
  bodyClassName,
}: FormDialogShellProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex max-h-[90vh] flex-col gap-0 overflow-hidden border-none bg-white p-0",
          sizeClasses[size],
          contentClassName
        )}
      >
        <DialogHeader className="shrink-0 space-y-0 rounded-t-3xl border-b border-gray-100 bg-white px-6 py-5">
          <div className="flex items-start justify-between gap-4 pr-8">
            <div className="flex min-w-0 items-center gap-3">
              {Icon ? (
                <div className={cn("rounded-xl p-2.5", iconClassName)}>
                  <Icon className="size-5" />
                </div>
              ) : null}
              <div className="min-w-0">
                <DialogTitle className="text-lg font-bold tracking-tight text-slate-900">
                  {title}
                </DialogTitle>
                {description ? (
                  <DialogDescription className="mt-1 text-sm text-slate-500">
                    {description}
                  </DialogDescription>
                ) : null}
              </div>
            </div>
            {headerExtra ? (
              <div className="flex shrink-0 items-center gap-2">{headerExtra}</div>
            ) : null}
          </div>
        </DialogHeader>

        <div className={cn("flex-1 overflow-y-auto", bodyClassName)}>{children}</div>

        {footer ? (
          <div className="flex shrink-0 items-center justify-end gap-3 border-t border-gray-100 bg-slate-50/90 px-6 py-4">
            {footer}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
