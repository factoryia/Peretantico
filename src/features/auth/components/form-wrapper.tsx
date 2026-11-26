import React from "react";
import { Sparkles } from "lucide-react";
import { useLocation } from "react-router";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/logo";

interface FormWrapperProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

export function FormWrapper({
  title,
  description,
  children,
}: FormWrapperProps) {
  const { pathname } = useLocation();

  return (
    <div className="relative z-10 w-full max-w-md rounded-3xl surface-card overflow-hidden">
      {/* Top brand accent line */}
      <div
        aria-hidden
        className="h-1 w-full bg-gradient-to-r from-[#0A4A73] via-sky-500 to-cyan-400"
      />
      <div className="px-6 sm:px-8 py-10">
        {/* Header */}
        <div className="text-center mb-7">
          <div className="mb-5 flex flex-col items-center">
            <div className="relative flex size-20 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-50 via-blue-50 to-white p-2.5 ring-1 ring-sky-200/80 shadow-sm">
              <Logo className="size-14 object-contain" />
            </div>

            {/* Welcome badge */}
            <div
              className={cn(
                "inline-flex items-center gap-1.5 bg-sky-50 px-3.5 py-1 rounded-full border border-sky-200 mt-4",
                pathname !== "/iniciar-sesion" && "hidden"
              )}
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-600" />
              <span className="text-xs font-medium text-sky-700">
                Bienvenido de vuelta
              </span>
            </div>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            {title}
          </h2>
          {description && (
            <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {/* children form */}
        {children}
      </div>
    </div>
  );
}
