import { SidebarHeader } from "@/components/navigation/sidebar-header";
import CostManagementPage from "../components/cost-page";

function CostPage() {
  return (
    <div className="h-full flex flex-col">
      <SidebarHeader
        title="Costos y Liquidación"
        subtitle="Calcula y liquida pagos de entregas completadas por repartidor"
      />
      <div className="flex-1 overflow-y-auto ambient-canvas p-4 md:p-6">
        <CostManagementPage />
      </div>
    </div>
  );
}

export default CostPage;
