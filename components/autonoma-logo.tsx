import { cn } from "@/lib/utils"

/**
 * Autonoma Bank mark: a bold "A" on a lime tile. Pure CSS/SVG, no asset file.
 */
export function AutonomaLogo({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-lg bg-primary font-black text-primary-foreground shadow-sm",
        className,
      )}
      aria-label="Autonoma Bank"
    >
      <span className="leading-none">A</span>
    </div>
  )
}
