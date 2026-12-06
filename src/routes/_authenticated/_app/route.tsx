import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { AlertTriangle, CreditCard, Loader2, LockKeyhole } from "lucide-react";
import { Suspense, useEffect, useMemo, type ReactNode } from "react";

import { AppHeader } from "@/components/app/AppHeader";
import { AppSidebar } from "@/components/app/AppSidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useProfilePreferenceSync } from "@/hooks/use-profile-preference-sync";
import { authenticatedDestination, activeMemberships } from "@/lib/access";
import { ActiveCompanyProvider, useActiveCompany } from "@/lib/active-company";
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
      <SubscriptionGate isPlatformOwner={workspace.isPlatformOwner}>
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
      </SubscriptionGate>
    </ActiveCompanyProvider>
  );
}


function SubscriptionGate({ children, isPlatformOwner }: { children: ReactNode; isPlatformOwner: boolean }) {
  const { active } = useActiveCompany();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const expired = !isPlatformOwner && (active.subscriptionStatus === "expired" ||
    active.subscriptionStatus === "suspended");
  const isBilling = pathname === "/billing" || pathname.startsWith("/billing/");
  const daysRemaining = active.subscriptionEndsAt
    ? Math.ceil((new Date(active.subscriptionEndsAt).getTime() - Date.now()) / 86_400_000)
    : null;
  const showWarning = !expired && daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= 3;

  useEffect(() => {
    if (expired && active.role === "owner" && !isBilling) {
      navigate({ to: "/billing", replace: true });
    }
  }, [expired, active.role, isBilling, navigate]);

  if (expired && active.role !== "owner") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-surface px-4 py-10">
        <div className="w-full max-w-lg rounded-xl border bg-card p-8 text-center shadow-sm">
          <LockKeyhole className="mx-auto mb-4 size-10 text-muted-foreground" />
          <h1 className="text-xl font-semibold">تم إيقاف الوصول إلى مساحة العمل</h1>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            انتهت صلاحية اشتراك الشركة. يرجى التواصل مع صاحب الشركة لتجديد الاشتراك واستعادة الوصول.
          </p>
        </div>
      </div>
    );
  }

  if (expired && active.role === "owner" && !isBilling) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (expired && active.role === "owner") {
    return (
      <div className="min-h-screen bg-gradient-surface px-4 py-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <LockKeyhole className="size-5 text-destructive" />
            <div>
              <p className="font-semibold">انتهى الاشتراك</p>
              <p className="text-sm text-muted-foreground">يمكنك الوصول إلى صفحة الاشتراكات والدفع لتجديد الخدمة.</p>
            </div>
          </div>
          <Outlet />
        </div>
      </div>
    );
  }

  return (
    <>
      {showWarning && (
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm md:mx-8">
          <AlertTriangle className="size-5 shrink-0 text-amber-600" />
          <p className="flex-1">
            {daysRemaining === 0
              ? "ينتهي اشتراك شركتك اليوم."
              : `متبقي ${daysRemaining} ${daysRemaining === 1 ? "يوم" : "أيام"} على انتهاء اشتراك شركتك.`}
          </p>
          {active.role === "owner" && (
            <Link to="/billing" className="inline-flex items-center gap-2 font-medium text-primary">
              <CreditCard className="size-4" /> تجديد الاشتراك
            </Link>
          )}
        </div>
      )}
      {children}
    </>
  );
}
