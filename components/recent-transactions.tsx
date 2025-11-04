import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface Transaction {
  name: string
  date: string
  amount: number
  type: "credit" | "debit" | "transfer"
}

interface RecentTransactionsProps {
  newTransactions?: Transaction[]
  allTransactions?: Transaction[]
}

export function RecentTransactions({ newTransactions = [], allTransactions: providedTransactions }: RecentTransactionsProps) {
  // Default transactions
  const defaultTransactions = [
    {
      name: "AWS Cloud Services",
      date: "Apr 24, 2023 at 1:30 PM",
      amount: 350,
      type: "debit" as const,
    },
    {
      name: "GitHub Pro",
      date: "Apr 22, 2023 at 11:45 AM",
      amount: 12,
      type: "debit" as const,
    },
    {
      name: "Investor Deposit",
      date: "Apr 20, 2023 at 9:00 AM",
      amount: 50000,
      type: "credit" as const,
    },
    {
      name: "Stripe Payment",
      date: "Apr 18, 2023 at 3:15 PM",
      amount: 2500,
      type: "credit" as const,
    },
    {
      name: "Google Suite",
      date: "Apr 15, 2023 at 10:30 AM",
      amount: 75,
      type: "debit" as const,
    },
  ]

  // Use provided transactions if available, otherwise combine new with defaults
  const allTransactions = providedTransactions || [...newTransactions, ...defaultTransactions].slice(0, 5)

  if (allTransactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-sm text-muted-foreground">No transactions found</p>
        <p className="text-xs text-muted-foreground mt-1">Try adjusting your filters</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {allTransactions.map((transaction, index) => (
        <div key={index} className="flex items-center p-3 rounded-lg hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-200">
          <Avatar className="h-10 w-10 border-2 border-slate-200">
            <AvatarImage src="/placeholder.svg" alt="Avatar" />
            <AvatarFallback className="bg-gradient-to-br from-[#1B365D] to-[#2C5282] text-white font-semibold">
              {transaction.name.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="ml-4 flex-1 space-y-1">
            <p className="text-sm font-semibold leading-none text-[#1B365D]">{transaction.name}</p>
            <p className="text-xs text-muted-foreground">{transaction.date}</p>
          </div>
          <div className={`ml-auto font-bold text-lg ${
            transaction.type === "credit" ? "text-emerald-600" : 
            transaction.type === "transfer" ? "text-blue-600" : 
            "text-red-600"
          }`}>
            {transaction.type === "credit" ? "+" : transaction.type === "transfer" ? "→" : "-"}$
            {transaction.amount.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

