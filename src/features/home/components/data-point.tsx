import { cn } from "@/lib/utils";

interface DataPointProps {
  label: string;
  value: string | React.ReactNode;
  highlight?: boolean;
  className?: string;
  noBorder?: boolean;
}

export function DataPoint({
  label,
  value,
  highlight = false,
  className,
  noBorder = false,
}: DataPointProps) {
  return (
    <div
      className={cn(
        "mb-4 pb-2.5 last:pb-0",
        !noBorder && "border-b border-dotted border-slate-200",
        className
      )}
    >
      <span className="block text-[11px] font-semibold text-slate-500 mb-1 uppercase tracking-wider">
        {label}
      </span>
      <div
        className={cn(
          "text-sm font-medium",
          highlight ? "text-[#0A4A73] font-semibold" : "text-slate-900"
        )}
      >
        {value}
      </div>
    </div>
  );
}
