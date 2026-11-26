import { ShieldCheck, Truck, User as UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function UserRoleBadge({ role }: { role?: string }) {
  if (role === "Administrador") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
        <ShieldCheck className="h-3 w-3" />
        Admin
      </span>
    );
  }

  if (role === "Repartidor") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700">
        <Truck className="h-3 w-3" />
        Repartidor
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
      )}
    >
      <UserIcon className="h-3 w-3" />
      Usuario
    </span>
  );
}
