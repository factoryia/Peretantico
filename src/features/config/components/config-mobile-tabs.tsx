import { Calendar, Layers, MessageCircle } from "lucide-react";
import { ServicesTab } from "@/features/config/components/services-tab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SpecialDatesTab } from "@/features/config/components/dates/especial-dates-tab";
import { WhatsappTab } from "@/features/config/components/whatsapp/whatsapp-tab";

export function ConfigMobileTabs() {
  return (
    <>
      {/* Tabs de configuración */}
      <Tabs defaultValue="servicios" className="space-y-4">
        <div className="border-b border-slate-200/80 pb-2">
          <TabsList className="grid w-full grid-cols-3 h-auto surface-panel rounded-xl p-1">
            <TabsTrigger
              value="servicios"
              className="flex items-center gap-2 py-3"
            >
              <Layers className="h-4 w-4" />
              <span>Servicios</span>
            </TabsTrigger>
            <TabsTrigger
              value="fechas"
              className="flex items-center gap-2 py-3"
            >
              <Calendar className="h-4 w-4" />
              <span>Fechas</span>
            </TabsTrigger>
            <TabsTrigger
              value="whatsapp"
              className="flex items-center gap-2 py-3"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="servicios" className="space-y-4">
          <ServicesTab />
        </TabsContent>

        <TabsContent value="fechas" className="space-y-4">
          <SpecialDatesTab />
        </TabsContent>

        <TabsContent value="whatsapp" className="space-y-4">
          <WhatsappTab />
        </TabsContent>
      </Tabs>
    </>
  );
}
