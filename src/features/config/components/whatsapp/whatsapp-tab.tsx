import { useEffect, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Loader2,
  MessageCircle,
  RefreshCw,
  Save,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { resolveConnectionStatus } from "@convex/whatsappConfig.helpers";

function readErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data: unknown }).data;
    if (typeof data === "string" && data.trim()) return data;
  }
  if (error instanceof Error && error.message && !error.message.startsWith("[CONVEX")) {
    return error.message;
  }
  return fallback;
}

function formatDate(timestamp: number | null | undefined): string {
  if (!timestamp) return "Nunca";
  return new Date(timestamp).toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function WhatsappTab() {
  const settings = useQuery(api.whatsappConfig.getSettings, {});
  const saveSettings = useMutation(api.whatsappConfig.saveSettings);
  const verifyConnection = useAction(api.whatsappConfig.verifyConnection);

  const [phoneNumber, setPhoneNumber] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  // Precarga el número guardado la primera vez que llegan los datos.
  useEffect(() => {
    if (settings?.phoneNumber) setPhoneNumber(settings.phoneNumber);
  }, [settings?.phoneNumber]);

  if (settings === undefined) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Cargando configuración...
      </div>
    );
  }

  if (settings === null) {
    return (
      <Card>
        <CardContent className="flex items-center gap-3 py-8 text-sm text-muted-foreground">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          Solo los administradores pueden ver y cambiar la conexión de WhatsApp.
        </CardContent>
      </Card>
    );
  }

  const connection = resolveConnectionStatus({
    lastVerifyOk: settings.lastVerifyOk,
    receivingMessages: settings.receivingMessages,
    lastOutboundOkAt: settings.lastOutboundOkAt,
  });

  const copyToClipboard = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copiado`);
    } catch {
      toast.error("No se pudo copiar. Selecciónelo y cópielo a mano.");
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await saveSettings({
        phoneNumber,
        apiKey: apiKey.trim() || undefined,
        webhookSecret: webhookSecret.trim() || undefined,
      });
      setApiKey("");
      setWebhookSecret("");
      toast.success("Conexión de WhatsApp guardada", {
        description: "Use \"Probar conexión\" para confirmar que quedó bien.",
      });
    } catch (error) {
      toast.error("No se pudo guardar", {
        description: readErrorMessage(error, "Intente de nuevo."),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleVerify = async () => {
    setIsVerifying(true);
    try {
      const result = await verifyConnection({});
      if (result.ok) toast.success(result.message);
      else toast.warning(result.message);
    } catch (error) {
      toast.error("No se pudo probar la conexión", {
        description: readErrorMessage(error, "Intente de nuevo."),
      });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-2.5 ring-1 ring-emerald-200/70">
                <MessageCircle className="h-5 w-5 text-emerald-700" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold text-slate-900">Conexión de WhatsApp</CardTitle>
                <CardDescription className="text-xs text-slate-500 mt-0.5">
                  Cambie el número o la llave de YCloud sin ayuda técnica.
                </CardDescription>
              </div>
            </div>
            {connection.status === "revisar" ? (
              <Badge className="border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100">
                <AlertTriangle className="mr-1 h-3 w-3" />
                {connection.label}
              </Badge>
            ) : connection.status === "sin_verificar" ? (
              <Badge variant="secondary">{connection.label}</Badge>
            ) : (
              <Badge className="border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100">
                <CheckCircle2 className="mr-1 h-3 w-3" />
                {connection.label}
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="surface-panel rounded-xl p-3.5 text-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Última verificación
              </p>
              <p className="mt-1 font-semibold text-slate-900">{formatDate(settings.lastVerifiedAt)}</p>
              <p className="mt-1 text-xs text-slate-600">
                {settings.lastVerifyMessage ?? connection.detail}
              </p>
            </div>
            <div className="surface-panel rounded-xl p-3.5 text-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Mensajes entrantes
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {settings.receivingMessages ? "Recibiendo" : "Sin actividad registrada"}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {settings.lastOutboundOkAt
                  ? `Último envío aceptado por YCloud: ${formatDate(settings.lastOutboundOkAt)}`
                  : "Sin envíos registrados en las últimas 24 horas"}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Guardado por última vez: {formatDate(settings.updatedAt)}
              </p>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="wa-phone" className="text-xs font-bold uppercase text-muted-foreground">
              Número de WhatsApp del negocio
            </Label>
            <Input
              id="wa-phone"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="Ej: 3101234567"
              className="h-11"
            />
            <p className="text-xs text-muted-foreground">
              Es el número que aparece en YCloud. Si es celular colombiano puede escribirlo sin el
              +57.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="wa-key" className="text-xs font-bold uppercase text-muted-foreground">
              API Key de YCloud
            </Label>
            <Input
              id="wa-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={
                settings.hasApiKey
                  ? `Guardada (${settings.apiKeyMasked}) — escriba una nueva solo si va a cambiarla`
                  : "Pegue aquí la API Key de YCloud"
              }
              className="h-11"
              autoComplete="off"
            />
            <p className="text-xs text-muted-foreground">
              Déjelo vacío para conservar la llave actual. Por seguridad nunca se vuelve a mostrar
              completa.
            </p>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="wa-secret"
              className="text-xs font-bold uppercase text-muted-foreground"
            >
              Clave secreta del webhook
            </Label>
            <Input
              id="wa-secret"
              type="password"
              value={webhookSecret}
              onChange={(e) => setWebhookSecret(e.target.value)}
              placeholder={
                settings.hasWebhookSecret
                  ? `Guardada (${settings.webhookSecretMasked}) — escriba una nueva solo si va a cambiarla`
                  : "Opcional: clave para validar los mensajes que llegan"
              }
              className="h-11"
              autoComplete="off"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={handleSave} disabled={isSaving} className="h-11">
              {isSaving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Guardar cambios
            </Button>
            <Button
              variant="outline"
              onClick={handleVerify}
              disabled={isVerifying}
              className="h-11"
            >
              {isVerifying ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="mr-2 h-4 w-4" />
              )}
              Probar conexión
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-sky-50 p-2.5 ring-1 ring-sky-200/70">
              <ShieldCheck className="h-5 w-5 text-sky-700" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold text-slate-900">Qué pegar en YCloud</CardTitle>
              <CardDescription className="text-xs text-slate-500 mt-0.5">
                En YCloud, cree un webhook y pegue esta dirección.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {settings.webhookUrl ? (
            <div className="flex flex-wrap items-center gap-2">
              <code className="flex-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-sky-700 font-mono">
                {settings.webhookUrl}
              </code>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(settings.webhookUrl!, "Enlace del webhook")}
              >
                <Copy className="mr-2 h-3.5 w-3.5" />
                Copiar
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No se pudo calcular el enlace del webhook. Escriba a soporte técnico.
            </p>
          )}
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Entre a YCloud y copie la API Key de su cuenta.</li>
            <li>Péguela arriba junto con el número de WhatsApp y guarde.</li>
            <li>En YCloud, cree el webhook con el enlace de esta tarjeta.</li>
            <li>Vuelva aquí y pulse "Probar conexión".</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
