import { SidebarHeader } from "@/components/navigation/sidebar-header";
import CustomerManagementPage from "../components/customer-page";

function Client() {
  return (
    <div className="h-full flex flex-col">
      <SidebarHeader
        title="Clientes"
        subtitle="Directorio de solicitantes registrados en la plataforma"
      />
      <div className="flex-1 overflow-y-auto ambient-canvas p-4 md:p-6">
        <div className="mx-auto max-w-[1440px] pb-8">
          <CustomerManagementPage />
        </div>
      </div>
    </div>
  );
}

export default Client;
