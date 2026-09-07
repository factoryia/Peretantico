import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { contactAvatarTone, contactInitials } from "../utils/format";

export function ContactAvatar({
  name,
  className,
  fallbackClassName,
}: {
  name: string;
  className?: string;
  fallbackClassName?: string;
}) {
  return (
    <Avatar className={cn("h-9 w-9 shrink-0", className)}>
      <AvatarFallback
        className={cn(
          "text-[11px] font-semibold tracking-wide",
          contactAvatarTone(name),
          fallbackClassName
        )}
      >
        {contactInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
