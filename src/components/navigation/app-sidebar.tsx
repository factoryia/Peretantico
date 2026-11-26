import { ChevronsUpDown, LogOut, Users } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { useEffect } from "react";
import { useAuthStore } from "@/features/auth/stores/use-auth-store";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroupLabel,
  SidebarRail,
} from "@/components/ui/sidebar";
import { data } from "@/constants";
import { Link, useLocation } from "react-router";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAuthActions } from "@convex-dev/auth/react";

export function AppSidebar() {
  const { pathname } = useLocation();
  const { signOut } = useAuthActions();
  const user = useQuery(api.profiles.getMe);
  const { authUser: localAuthUser, setAuthUser, logout } = useAuthStore();

  const authUser = user
    ? {
        name: user.fullName?.trim() || "Usuario",
        roles: user.roles?.map((r: any) => r.name) || [],
      }
    : localAuthUser;

  useEffect(() => {
    if (user) {
      const newUid = user.userId || user._id || "";
      if (!localAuthUser || localAuthUser.uid !== newUid) {
        setAuthUser({
          uid: newUid,
          name: user.fullName?.trim() || "Usuario",
          roles: user.roles?.map((r: any) => r.name) || [],
        });
      }
    }
  }, [user, localAuthUser, setAuthUser]);

  const roleLabel =
    authUser?.roles?.filter((r) => r !== "authenticated")[0] ||
    authUser?.roles?.[0] ||
    "Rol";

  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-slate-200/80 bg-white shadow-[1px_0_12px_-6px_rgba(15,23,42,0.08)]"
    >
      <SidebarHeader className="border-b border-slate-200/75 bg-gradient-to-b from-sky-50/70 to-white px-3 py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="h-auto py-2 px-2 rounded-xl hover:bg-slate-100/80 data-[state=open]:bg-slate-100 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:justify-center! group-data-[collapsible=icon]:items-center! group-data-[collapsible=icon]:min-h-12"
            >
              <div className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-50 to-blue-100/70 p-1 ring-1 ring-sky-200/80 shadow-xs">
                <Logo className="size-8 object-contain" />
              </div>
              <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                <span className="truncate font-semibold text-base tracking-tight text-[#0A4A73]">
                  Pere Tántico
                </span>
                <span className="truncate text-[11px] font-medium text-sky-600">
                  Centro de Operaciones
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="bg-white px-3 py-4">
        <SidebarGroup className="p-0">
          <SidebarGroupLabel className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 group-data-[collapsible=icon]:hidden">
            Plataforma
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {data.navMain
                .filter((item) => {
                  const isDistributor = authUser?.roles?.some((role) =>
                    ["distributor", "repartidor"].includes(role.toLowerCase())
                  );
                  const isAdmin = authUser?.roles?.some((role) =>
                    ["admin", "administrador", "superadmin"].includes(
                      role.toLowerCase()
                    )
                  );
                  if (isDistributor && !isAdmin) {
                    return item.url === "/mis-entregas";
                  }
                  if (!isDistributor && item.distributorNav) {
                    return false;
                  }
                  return true;
                })
                .map((item) => {
                  const isActive =
                    pathname === item.url ||
                    (item.url === "/mis-entregas" && pathname === "/");

                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        tooltip={item.title}
                        className={cn(
                          "relative py-2.5 px-3 h-auto rounded-xl text-slate-600 transition-all duration-150 hover:bg-slate-100/90 hover:text-slate-900 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2 group-data-[collapsible=icon]:mx-auto",
                          isActive &&
                            "bg-gradient-to-r from-sky-50 via-sky-50/70 to-transparent text-[#0A4A73] font-semibold ring-1 ring-sky-200/80 shadow-[0_2px_8px_-4px_rgba(2,132,199,0.22)] hover:text-[#0A4A73] hover:bg-sky-50"
                        )}
                      >
                        <Link to={item.url}>
                          {isActive && (
                            <span
                              aria-hidden
                              className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-sky-600 group-data-[collapsible=icon]:hidden"
                            />
                          )}
                          <item.icon
                            className={cn(
                              "min-w-4 min-h-4 size-[18px] transition-colors",
                              isActive ? "text-sky-600" : "text-slate-400"
                            )}
                          />
                          <span className="ml-1 text-sm group-data-[collapsible=icon]:hidden">
                            {item.title}
                          </span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3 bg-white border-t border-slate-200/75">
        <SidebarMenu>
          <SidebarMenuItem className="group-data-[collapsible=icon]:mx-auto">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-2.5 py-2 hover:bg-slate-100/90 hover:border-slate-300/80 data-[state=open]:bg-slate-100 cursor-pointer transition-all"
                >
                  <Avatar className="h-8 w-8 rounded-lg ring-1 ring-sky-200">
                    {authUser?.name ? (
                      <AvatarFallback className="rounded-lg bg-gradient-to-br from-sky-100 to-blue-100 text-[#0A4A73] font-semibold text-xs">
                        {authUser.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    ) : (
                      <AvatarFallback className="rounded-lg bg-slate-200 text-slate-700 text-xs">
                        PT
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-semibold text-slate-800 text-xs uppercase tracking-wide">
                      {authUser?.name || "Usuario"}
                    </span>
                    <span className="truncate text-[11px] text-sky-700 capitalize">
                      {roleLabel}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4 text-slate-400 group-data-[collapsible=icon]:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10"
                side="right"
                align="end"
                sideOffset={8}
              >
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-2.5 px-2 py-2 text-left text-sm">
                    <Avatar className="h-8 w-8 rounded-lg ring-1 ring-sky-200">
                      <AvatarFallback className="rounded-lg bg-gradient-to-br from-sky-100 to-blue-100 text-[#0A4A73] font-semibold text-xs">
                        {authUser?.name
                          ? authUser.name.charAt(0).toUpperCase()
                          : "PT"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold text-slate-800 text-xs uppercase">
                        {authUser?.name || "Usuario"}
                      </span>
                      <span className="truncate text-[11px] text-slate-500">
                        {roleLabel}
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-slate-100" />
                <DropdownMenuItem asChild className="rounded-lg focus:bg-slate-100">
                  <Link to="/usuarios" className="cursor-pointer">
                    <Users className="mr-2 h-4 w-4 text-sky-600" />
                    Gestión de usuarios
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    void signOut();
                    logout();
                  }}
                  className="rounded-lg text-rose-600 focus:bg-rose-50 focus:text-rose-700 cursor-pointer"
                >
                  <LogOut className="mr-2 h-4 w-4 text-rose-600" />
                  Cerrar Sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
