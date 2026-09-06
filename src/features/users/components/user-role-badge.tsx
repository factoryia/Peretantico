import { ShieldCheck, Truck, User as UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function UserRoleBadge({ role }: { role?: string }) {
  if (role === "Administrador") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">
        <ShieldCheck className="h-3 w-3" />
        Admin
      </span>
    );
  }

  if (role === "Repartidor") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
        <Truck className="h-3 w-3" />
        Repartidor
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
      )}
    >
      <UserIcon className="h-3 w-3" />
      Usuario
    </span>
  );
}
