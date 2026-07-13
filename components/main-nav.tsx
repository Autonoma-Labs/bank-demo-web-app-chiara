import type React from "react"
import Link from "next/link"

import { cn } from "@/lib/utils"
import { AutonomaLogo } from "@/components/autonoma-logo"

export function MainNav({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <nav className={cn("flex items-center space-x-6 lg:space-x-8", className)} {...props}>
      <Link href="/" className="flex items-center space-x-3 font-semibold">
        <AutonomaLogo className="h-8 w-8 text-lg" />
        <span className="text-lg font-bold text-foreground">
          Autonoma Bank
        </span>
      </Link>
      <Link href="/" className="text-sm font-semibold text-foreground transition-colors hover:text-primary border-b-2 border-primary pb-1">
        Dashboard
      </Link>
      <Link href="#" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
        Accounts
      </Link>
      <Link href="#" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
        Cards
      </Link>
      <Link href="#" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
        Payments
      </Link>
      <Link href="#" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
        Investments
      </Link>
    </nav>
  )
}

