import { Outlet } from "react-router";

import { AppSidebar } from "@/components/navigation/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export function DashboardLayout() {
  return (
    <SidebarProvider className="h-full overflow-hidden bg-white">
      <AppSidebar />
      <SidebarInset className="relative h-screen overflow-hidden flex flex-col ambient-canvas">
        <main className="relative z-10 flex-1 overflow-hidden">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
