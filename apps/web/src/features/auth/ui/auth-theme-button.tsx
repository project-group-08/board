"use client";

import { useTheme } from "@/shared/lib/theme";
import { Button } from "@/shared/ui/button";

export function AuthThemeButton() {
  const { toggleTheme } = useTheme();

  return (
    <Button
      variant="outline"
      size="small"
      className="fixed top-4 right-4 z-10"
      onClick={toggleTheme}
    >
      Сменить тему
    </Button>
  );
}
