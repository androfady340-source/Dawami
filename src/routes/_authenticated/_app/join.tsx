import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { JoinCompanyForm } from "@/components/app/JoinCompanyForm";
import { PageHeader } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { usePreferences } from "@/lib/preferences";
import { workspaceQueryOptions } from "@/lib/workspace.queries";

export const Route = createFileRoute("/_authenticated/_app/join")({
  head: () => ({
    meta: [
      { title: "Join a company · DAWAMI" },
      { name: "description", content: "Request to join another company on DAWAMI." },
      { property: "og:title", content: "Join a company · DAWAMI" },
      { property: "og:description", content: "Request to join another company on DAWAMI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: JoinPage,
});

function JoinPage() {
  const { t, fmt } = usePreferences();
  const queryClient = useQueryClient();
  const { data: workspace } = useSuspenseQuery(workspaceQueryOptions());

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.join.title} subtitle={t.join.subtitle} />
      <div className="grid gap-6 md:grid-cols-5">
        <Card className="shadow-card md:col-span-3">
          <CardContent className="p-6">
            <JoinCompanyForm
              onJoined={async ({ companyName }) => {
                if (companyName)
                  toast.success(fmt(t.onboarding.joinSent, { company: companyName }));
                await queryClient.invalidateQueries({ queryKey: ["workspace"] });
              }}
            />
          </CardContent>
        </Card>
        <Card className="shadow-card md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">{t.join.yourRequests}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {workspace.memberships.map((m) => (
              <div key={m.memberId} className="flex items-center justify-between gap-3">
                <span className="truncate text-sm font-medium">{m.companyName}</span>
                <StatusBadge status={m.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
