import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, ShieldOff, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { usePreferences } from "@/lib/preferences";

export function NoAccess({ message }: { message: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <ShieldOff className="size-6" />
      </span>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

export function EmptyState({ icon, message }: { icon: ReactNode; message: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center">
      <span className="text-muted-foreground [&_svg]:size-6">{icon}</span>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

export function RouteError() {
  const router = useRouter();
  const { t } = usePreferences();
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center"
    >
      <TriangleAlert className="size-7 text-destructive" />
      <p className="text-sm text-muted-foreground">{t.common.genericError}</p>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => router.invalidate()}>
          {t.pending.checkAgain}
        </Button>
        <Button variant="ghost" asChild>
          <Link to="/dashboard">
            <ArrowLeft className="rtl:rotate-180" />
            {t.nav.overview}
          </Link>
        </Button>
      </div>
    </div>
  );
}
