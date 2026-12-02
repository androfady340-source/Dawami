import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { Suspense, useEffect, useMemo } from "react";

import { AppHeader } from "@/components/app/AppHeader";
import { AppSidebar } from "@/components/app/AppSidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useProfilePreferenceSync } from "@/hooks/use-profile-preference-sync";
import { authenticatedDestination, activeMemberships } from "@/lib/access";
import { ActiveCompanyProvider } from "@/lib/active-company";
import { workspaceQueryOptions } from "@/lib/workspace.queries";

/**
 * Main signed-in shell: requires at least one ACTIVE company membership.
 * Pending users wait for approval; rejected, inactive and archived users go to onboarding.
 */
export const Route = createFileRoute("/_authenticated/_app")({
  loader: async ({ context }) => {
    const workspace = await context.queryClient.fetchQuery(workspaceQueryOptions());
    const destination = authenticatedDestination(workspace.memberships, workspace.isPlatformOwner);
    if (destination === "platform-owner") throw redirect({ to: "/platform-owner" });
    if (destination === "pending") throw redirect({ to: "/pending" });
    if (destination === "onboarding") throw redirect({ to: "/onboarding" });
  },
  component: AppLayout,
});

function AppLayout() {
  const { data: workspace } = useSuspenseQuery(workspaceQueryOptions());
  useProfilePreferenceSync(workspace);
  const memberships = useMemo(
    () => activeMemberships(workspace.memberships),
    [workspace.memberships],
  );
  const destination = authenticatedDestination(workspace.memberships, workspace.isPlatformOwner);
  const navigate = useNavigate();

  // Access can be removed while the app is open (deactivated, archived): leave the workspace.
  useEffect(() => {
    if (destination === "platform-owner") navigate({ to: "/platform-owner", replace: true });
    else if (destination === "pending") navigate({ to: "/pending", replace: true });
    else if (destination === "onboarding") navigate({ to: "/onboarding", replace: true });
  }, [destination, navigate]);

  if (memberships.length === 0) return null;

  return (
    <ActiveCompanyProvider memberships={memberships}>
      <SidebarProvider>
        <div className="flex min-h-screen w-full">
          <AppSidebar />
          <SidebarInset className="bg-gradient-surface">
            <AppHeader workspace={workspace} />
            <div className="flex-1 px-4 py-6 md:px-8 md:py-8">
              <Suspense
                fallback={
                  <div className="flex justify-center py-24 text-muted-foreground" role="status">
                    <Loader2 className="size-6 animate-spin" />
                  </div>
                }
              >
                <Outlet />
              </Suspense>
            </div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </ActiveCompanyProvider>
  );
}
