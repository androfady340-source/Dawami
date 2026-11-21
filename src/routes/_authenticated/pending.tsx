import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { Hourglass, Loader2, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { JoinCompanyForm } from "@/components/app/JoinCompanyForm";
import { StandaloneShell } from "@/components/app/StandaloneShell";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useProfilePreferenceSync } from "@/hooks/use-profile-preference-sync";
import { accessDestination } from "@/lib/access";
import { usePreferences } from "@/lib/preferences";
import { workspaceQueryOptions } from "@/lib/workspace.queries";

export const Route = createFileRoute("/_authenticated/pending")({
  head: () => ({
    meta: [
      { title: "Waiting for approval · DAWAMI" },
      { name: "description", content: "Your request to join a company on DAWAMI is pending." },
      { property: "og:title", content: "Waiting for approval · DAWAMI" },
      {
        property: "og:description",
        content: "Your request to join a company on DAWAMI is pending.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ context }) => {
    const workspace = await context.queryClient.fetchQuery(workspaceQueryOptions());
    const destination = accessDestination(workspace.memberships);
    if (destination === "app") throw redirect({ to: "/dashboard" });
    if (destination === "onboarding") throw redirect({ to: "/onboarding" });
  },
  component: PendingPage,
});

function PendingPage() {
  const { t, fmt } = usePreferences();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // Poll so an approval opens the workspace without a manual refresh.
  const {
    data: workspace,
    refetch,
    isFetching,
  } = useSuspenseQuery({
    ...workspaceQueryOptions(),
    refetchInterval: 30_000,
  });
  useProfilePreferenceSync(workspace);
  const [showJoin, setShowJoin] = useState(false);

  const destination = accessDestination(workspace.memberships);
  useEffect(() => {
    if (destination === "app") navigate({ to: "/dashboard", replace: true });
    else if (destination === "onboarding") navigate({ to: "/onboarding", replace: true });
  }, [destination, navigate]);

  const pending = workspace.memberships.filter((m) => m.status === "pending");
  const first = pending[0];

  async function checkAgain() {
    const { data } = await refetch();
    if (data && accessDestination(data.memberships) === "pending") toast(t.pending.stillPending);
  }

  return (
    <StandaloneShell>
      <div className="space-y-3 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-gold text-gold-foreground shadow-gold">
          <Hourglass className="size-7" />
        </span>
        <h1 className="text-3xl font-semibold">{t.pending.title}</h1>
        {first && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {fmt(t.pending.body, { company: first.companyName })}
          </p>
        )}
      </div>

      <Card className="shadow-card">
        <CardContent className="divide-y p-0">
          {workspace.memberships
            .filter((m) => m.status === "pending" || m.status === "rejected")
            .map((m) => (
              <div key={m.memberId} className="flex items-center justify-between gap-3 px-5 py-4">
                <span className="truncate font-medium">{m.companyName}</span>
                <StatusBadge status={m.status} />
              </div>
            ))}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="hero"
          size="lg"
          className="flex-1"
          onClick={() => void checkAgain()}
          disabled={isFetching}
        >
          {isFetching ? <Loader2 className="animate-spin" /> : <RefreshCw />}
          {t.pending.checkAgain}
        </Button>
        <Button
          variant="outline"
          size="lg"
          className="flex-1"
          onClick={() => setShowJoin((v) => !v)}
        >
          {t.pending.joinAnother}
        </Button>
      </div>

      {showJoin && (
        <Card className="shadow-card">
          <CardContent className="p-6">
            <JoinCompanyForm
              autoFocus
              onJoined={async ({ companyName }) => {
                if (companyName)
                  toast.success(fmt(t.onboarding.joinSent, { company: companyName }));
                setShowJoin(false);
                await queryClient.invalidateQueries({ queryKey: ["workspace"] });
              }}
            />
          </CardContent>
        </Card>
      )}
    </StandaloneShell>
  );
}
