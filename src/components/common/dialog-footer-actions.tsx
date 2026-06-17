import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface DialogFooterActionsProps {
  onCancel: () => void;
  cancelLabel?: string;
  submitLabel?: string;
  onSubmit?: () => void;
  submitType?: "button" | "submit";
  submitForm?: string;
  isSubmitting?: boolean;
  submitDisabled?: boolean;
  submitVariant?: "default" | "destructive";
  extra?: ReactNode;
  className?: string;
}

export function DialogFooterActions({
  onCancel,
  cancelLabel = "Cancelar",
  submitLabel,
  onSubmit,
  submitType = "submit",
  submitForm,
  isSubmitting = false,
  submitDisabled = false,
  submitVariant = "default",
  extra,
  className,
}: DialogFooterActionsProps) {
  return (
    <div className={cn("flex w-full items-center justify-end gap-3", className)}>
      {extra}
      <Button
        type="button"
        variant="outline"
        onClick={onCancel}
        disabled={isSubmitting}
        className="h-11 rounded-xl px-5"
      >
        {cancelLabel}
      </Button>
      {submitLabel ? (
        <Button
          type={submitType}
          form={submitForm}
          variant={submitVariant}
          onClick={onSubmit}
          disabled={isSubmitting || submitDisabled}
          className="h-11 min-w-[140px] rounded-xl px-5 font-bold uppercase tracking-wide shadow-lg shadow-primary/20"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Guardando...
            </>
          ) : (
            submitLabel
          )}
        </Button>
      ) : null}
    </div>
  );
}
