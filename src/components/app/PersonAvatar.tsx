import { initialsFor } from "@/components/app/UserMenu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function PersonAvatar({
  name,
  email,
  avatarUrl,
  className,
}: {
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  className?: string;
}) {
  return (
    <Avatar className={cn("size-9", className)}>
      {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
      <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
        {initialsFor(name, email)}
      </AvatarFallback>
    </Avatar>
  );
}
