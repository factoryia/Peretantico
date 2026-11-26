import { Navigate, Outlet } from "react-router";
import { useConvexAuth } from "convex/react";
import { useAuthStore } from "@/features/auth/stores/use-auth-store";
import { useEffect } from "react";
import { Loader } from "lucide-react";

export function PrivateRoutes() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { setIsAuthorized } = useAuthStore();

  console.log("[PrivateRoutes] Auth State:", { isAuthenticated, isLoading });

  useEffect(() => {
    if (!isLoading) {
      console.log("[PrivateRoutes] Syncing store. IsAuthenticated:", isAuthenticated);
      setIsAuthorized(isAuthenticated);
    }
  }, [isAuthenticated, isLoading, setIsAuthorized]);

  if (isLoading) {
    console.log("[PrivateRoutes] Loading...");
    return (
      <div className="flex h-screen w-full items-center justify-center ambient-canvas">
        <div className="flex flex-col items-center gap-3">
          <Loader className="h-8 w-8 animate-spin text-sky-600" />
          <span className="text-xs font-medium text-slate-500">Cargando panel...</span>
        </div>
      </div>
    );
  }

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    console.warn("[PrivateRoutes] Not authenticated, redirecting to login");
    return <Navigate to="/iniciar-sesion" replace />;
  }

  console.log("[PrivateRoutes] Authenticated, rendering Outlet");
  return <Outlet />;
}
