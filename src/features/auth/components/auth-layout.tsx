import { Outlet } from "react-router";

export function AuthLayout() {
  return (
    <div className="relative min-h-screen h-screen overflow-hidden bg-[#F4F7FB] flex items-center justify-center p-4">
      {/* Subtle soft light spotlights */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -left-32 h-[480px] w-[480px] rounded-full bg-sky-300/25 blur-[110px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-36 -right-32 h-[520px] w-[520px] rounded-full bg-blue-300/20 blur-[120px]"
      />

      {/* Subtle architectural grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 opacity-60"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(15, 23, 42, 0.04) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(15, 23, 42, 0.04) 1px, transparent 1px)
          `,
          backgroundSize: "36px 36px",
          maskImage:
            "radial-gradient(ellipse 75% 75% at 50% 50%, #000 35%, transparent 90%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 75% 75% at 50% 50%, #000 35%, transparent 90%)",
        }}
      />

      <Outlet />
    </div>
  );
}
