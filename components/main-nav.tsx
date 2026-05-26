import type React from "react"
import Link from "next/link"

import { cn } from "@/lib/utils"
import { AutonomaLogo } from "@/components/autonoma-logo"

export function MainNav({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <nav className={cn("flex items-center space-x-6 lg:space-x-8", className)} {...props}>
      <Link href="/" className="flex items-center space-x-3 font-semibold">
        <AutonomaLogo className="h-8 w-8 text-lg" />
        <span className="text-lg font-bold text-white">
          Autonoma Bank
        </span>
      </Link>
      <Link href="/" className="text-sm font-semibold text-white/90 transition-colors hover:text-white border-b-2 border-transparent hover:border-white/50 pb-1">
        Dashboard
      </Link>
      <Link href="#" className="text-sm font-medium text-white/70 transition-colors hover:text-white">
        Accounts
      </Link>
      <Link href="#" className="text-sm font-medium text-white/70 transition-colors hover:text-white">
        Cards
      </Link>
      <Link href="#" className="text-sm font-medium text-white/70 transition-colors hover:text-white">
        Payments
      </Link>
      <Link href="#" className="text-sm font-medium text-white/70 transition-colors hover:text-white">
        Investments
      </Link>
    </nav>
  )
}

