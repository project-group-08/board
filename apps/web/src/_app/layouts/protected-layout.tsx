"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { AuthGuard } from "@/features/auth";

export function ProtectedLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  // Layout сохраняется при навигации: новый путь требует новой проверки доступа.
  return (
    <AuthGuard key={pathname} pathname={pathname}>
      {children}
    </AuthGuard>
  );
}
