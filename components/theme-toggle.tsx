"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { Switch } from "@/components/ui/switch"

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  // Avoid hydration mismatch: only reflect the resolved theme after mount.
  React.useEffect(() => setMounted(true), [])

  const isDark = resolvedTheme.toLowerCase() === "dark"

  return (
    <div className="flex items-center gap-2">
      <Sun
        className={`h-4 w-4 transition-colors ${
          mounted && !isDark ? "text-primary" : "text-muted-foreground"
        }`}
      />
      <Switch
        // Default theme is dark, so reflect that until mounted to avoid a flip.
        checked={mounted ? isDark : true}
        onCheckedChange={(checked) => setTheme(checked ? "light" : "dark")}
        aria-label={
          mounted ? `Switch to ${isDark ? "light" : "dark"} mode` : "Toggle theme"
        }
      />
      <Moon
        className={`h-4 w-4 transition-colors ${
          mounted && isDark ? "text-primary" : "text-muted-foreground"
        }`}
      />
    </div>
  )
}
