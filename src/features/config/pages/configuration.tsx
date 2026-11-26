import { useState } from "react";
import { SidebarHeader } from "@/components/navigation/sidebar-header";
import { ConfigSidebar } from "@/features/config/components/config-sidebar";
import { ServicesTab } from "@/features/config/components/services-tab";
import { SpecialDatesTab } from "../components/dates/especial-dates-tab";
import { ConfigMobileTabs } from "../components/config-mobile-tabs";
import { WhatsappTab } from "../components/whatsapp/whatsapp-tab";

export function Configuration() {
  const [activeSection, setActiveSection] = useState("servicios");

  const renderContent = () => {
    switch (activeSection) {
      case "servicios":
        return <ServicesTab />;
      case "fechas":
        return <SpecialDatesTab />;
      case "whatsapp":
        return <WhatsappTab />;
      default:
        return <ServicesTab />;
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <SidebarHeader
        title="Configuración"
        subtitle="Administra el catálogo de servicios, fechas especiales y conexión de WhatsApp"
      />
      {/* Desktop view */}
      <div className="hidden min-h-0 flex-1 overflow-hidden lg:flex">
        <ConfigSidebar
          activeSection={activeSection}
          onSectionChange={setActiveSection}
        />
        <div className="min-h-0 flex-1 overflow-y-auto ambient-canvas p-5 pb-20 md:px-7">
          <div className="mx-auto max-w-5xl">{renderContent()}</div>
        </div>
      </div>

      {/* Mobile view */}
      <div className="block min-h-0 flex-1 overflow-y-auto ambient-canvas p-4 pb-20 md:px-6 lg:hidden">
        <ConfigMobileTabs />
      </div>
    </div>
  );
}
