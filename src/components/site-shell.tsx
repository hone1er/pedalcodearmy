"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isFullscreenGame = pathname === "/game" || pathname.startsWith("/game/");

  if (isFullscreenGame) {
    return (
      <div className="min-h-[100dvh] bg-[#0D0C0A] text-cream">{children}</div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <SiteHeader />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}
