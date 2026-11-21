import { Link, useRouterState } from "@tanstack/react-router";
import { Check, ChevronsUpDown } from "lucide-react";

import { Logo, LogoMark } from "@/components/brand/Logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { useActiveCompany } from "@/lib/active-company";
import { isNavItemVisible, NAV_GROUPS } from "@/lib/navigation";
import { usePreferences } from "@/lib/preferences";

function CompanyBadge({ name }: { name: string }) {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary font-display text-sm font-semibold text-sidebar-primary-foreground">
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

function CompanySwitcher() {
  const { active, memberships, setActiveCompany } = useActiveCompany();
  const { t } = usePreferences();

  const content = (
    <>
      <CompanyBadge name={active.companyName} />
      <span className="grid flex-1 text-start leading-tight group-data-[collapsible=icon]:hidden">
        <span className="truncate text-sm font-semibold">{active.companyName}</span>
        <span className="truncate text-xs text-sidebar-foreground/65">{t.roles[active.role]}</span>
      </span>
    </>
  );

  if (memberships.length < 2) {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-sidebar-accent/60 p-2 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
        {content}
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton size="lg" className="bg-sidebar-accent/60">
          {content}
          <ChevronsUpDown className="ms-auto size-4 opacity-60 group-data-[collapsible=icon]:hidden" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        {memberships.map((m) => (
          <DropdownMenuItem
            key={m.companyId}
            onSelect={() => setActiveCompany(m.companyId)}
            className="gap-2"
          >
            <span className="flex-1 truncate">{m.companyName}</span>
            <span className="text-xs text-muted-foreground">{t.roles[m.role]}</span>
            {m.companyId === active.companyId && <Check className="size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppSidebar() {
  const { t, dir } = usePreferences();
  const { active } = useActiveCompany();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <Sidebar side={dir === "rtl" ? "right" : "left"} collapsible="icon">
      <SidebarHeader className="gap-3 p-3">
        <Link to="/dashboard" className="flex items-center px-1 py-1 text-sidebar-foreground">
          <Logo className="group-data-[collapsible=icon]:hidden" />
          <LogoMark className="hidden size-8 group-data-[collapsible=icon]:inline-flex" />
        </Link>
        <CompanySwitcher />
      </SidebarHeader>

      <SidebarContent>
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter((item) => isNavItemVisible(item, active));
          if (items.length === 0) return null;
          return (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel className="text-sidebar-foreground/50">
                {t.nav[group.label]}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((item) => {
                    const isActive = pathname === item.to || pathname.startsWith(`${item.to}/`);
                    return (
                      <SidebarMenuItem key={item.to}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          tooltip={t.nav[item.label]}
                          className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground data-[active=true]:hover:bg-sidebar-primary data-[active=true]:hover:text-sidebar-primary-foreground"
                        >
                          <Link to={item.to}>
                            <item.icon />
                            <span>{t.nav[item.label]}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="p-3 group-data-[collapsible=icon]:hidden">
        <p className="text-xs leading-relaxed text-sidebar-foreground/45">{t.common.tagline}</p>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
