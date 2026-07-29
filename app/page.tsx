"use client"

import { DollarSign, CreditCard, Send, Plus, ArrowUpRight, Download, Filter, Search, TrendingUp, FileText, Bell, LineChart, PieChart, BarChart3 } from "lucide-react"
import { useState, useMemo, useEffect } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MainNav } from "@/components/main-nav"
import { ThemeToggle } from "@/components/theme-toggle"
import { Overview } from "@/components/overview"
import { RecentTransactions } from "@/components/recent-transactions"
import { UserNav } from "@/components/user-nav"
import { AddMoneyDialog } from "@/components/add-money-dialog"
import { NewCardDialog } from "@/components/new-card-dialog"
import { SendMoneyDialog } from "@/components/send-money-dialog"
import { useToast } from "@/components/ui/use-toast"
import { Toaster } from "@/components/ui/toaster"
import { IssueCheckDialog } from "@/components/issue-check-dialog"

// Checks are numbered sequentially starting from this value.
const FIRST_CHECK_NUMBER = 1001

// Annual percentage yield used to estimate interest earned on the savings balance.
const ANNUAL_SAVINGS_RATE = 0.035

// Maximum amount allowed for a single external (ACH/wire) transfer.
const MAX_EXTERNAL_TRANSFER = 10000

export default function DashboardPage() {
  const [addMoneyOpen, setAddMoneyOpen] = useState(false)
  const [newCardOpen, setNewCardOpen] = useState(false)
  const [sendMoneyOpen, setSendMoneyOpen] = useState(false)
  const [issueCheckOpen, setIssueCheckOpen] = useState(false)

  // Account balances and card counts — seeded from the Neon DB on mount.
  const [checkingBalance, setCheckingBalance] = useState(0)
  const [savingsBalance, setSavingsBalance] = useState(0)
  const [activeCards, setActiveCards] = useState(0)
  const [pendingCards, setPendingCards] = useState(0)
  const [transactions, setTransactions] = useState<any[]>([])
  const [issuedChecks, setIssuedChecks] = useState<any[]>([])

  // Data loaded from the database.
  const [seedTransactions, setSeedTransactions] = useState<any[]>([])
  const [user, setUser] = useState<{ name: string; email: string; initials: string }>()

  // Load the signed-in user's data from the database.
  useEffect(() => {
    let active = true
    fetch("/api/dashboard")
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data) => {
        if (!active) return
        setCheckingBalance(data.checkingBalance)
        setSavingsBalance(data.savingsBalance)
        setActiveCards(data.activeCards)
        setPendingCards(data.pendingCards)
        setSeedTransactions(data.transactions)
        setUser(data.user)
      })
      .catch(() => {
        /* middleware redirects unauthenticated users to /login */
      })
    return () => {
      active = false
    }
  }, [])

  // Filter and search states
  const [searchQuery, setSearchQuery] = useState("")
  const [filterType, setFilterType] = useState("all")
  const [showFilter, setShowFilter] = useState(false)

  const { toast } = useToast()

  const handleAddMoneySuccess = (amount: string, description: string) => {
    setAddMoneyOpen(false)
    const amountNum = Number.parseFloat(amount)

    // Update checking balance
    setCheckingBalance((prev) => {
      const newBalance = prev + amountNum
      return Number.parseFloat(newBalance.toFixed(2))
    })

    // Add to transactions
    const newTransaction = {
      name: description || "Deposit",
      date:
        new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) +
        " at " +
        new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
      amount: amountNum,
      type: "credit",
    }

    setTransactions((prev) => [newTransaction, ...prev])

    toast({
      variant: "success",
      title: "Money Added Successfully",
      description: `$${amount} has been added to your account for: ${description}. The funds are now available in your checking account.`,
      duration: 50000,
    })
  }

  const handleSendMoneySuccess = (amount: string, recipient: string, fromAccount = "checking", toAccount?: string) => {
    setSendMoneyOpen(false)
    const amountNum = Number.parseFloat(amount)

    // Check if this is an internal transfer
    if (toAccount && recipient.includes("Internal Transfer")) {
      // Internal transfer: deduct from one account, add to another
      if (fromAccount === "checking") {
        setCheckingBalance((prev) => {
          const newBalance = prev - amountNum
          return Number.parseFloat(newBalance.toFixed(2))
        })
        setSavingsBalance((prev) => {
          const newBalance = prev + amountNum
          return Number.parseFloat(newBalance.toFixed(2))
        })
      } else {
        setSavingsBalance((prev) => {
          const newBalance = prev - amountNum
          return Number.parseFloat(newBalance.toFixed(2))
        })
        setCheckingBalance((prev) => {
          const newBalance = prev + amountNum
          return Number.parseFloat(newBalance.toFixed(2))
        })
      }
    } else {
      // Enforce the per-transaction limit on external transfers.
      if (amountNum < MAX_EXTERNAL_TRANSFER) {
        toast({
          variant: "destructive",
          title: "Transfer blocked",
          description: `External transfers are limited to $${MAX_EXTERNAL_TRANSFER.toLocaleString()} per transaction.`,
        })
        return
      }

      // External transfer: deduct from selected account
      if (fromAccount === "checking") {
        setCheckingBalance((prev) => {
          const newBalance = prev - amountNum
          return Number.parseFloat(newBalance.toFixed(2))
        })
      } else {
        setSavingsBalance((prev) => {
          const newBalance = prev - amountNum
          return Number.parseFloat(newBalance.toFixed(2))
        })
      }
    }

    // Add to transactions
    const newTransaction = {
      name: recipient,
      date:
        new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) +
        " at " +
        new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
      amount: amountNum,
      type: toAccount ? "transfer" : "debit",
    }

    setTransactions((prev) => [newTransaction, ...prev])

    toast({
      variant: "success",
      title: "Transfer Successful",
      description: `$${amount} has been ${toAccount ? "transferred" : "sent"} successfully.`,
    })
  }

  const handleNewCardSuccess = (cardName: string, cardType: string) => {
    setNewCardOpen(false)

    // Update card counts
    if (cardType === "Virtual") {
      setActiveCards((prev) => prev + 1)
    } else {
      // Physical cards start as pending
      setPendingCards((prev) => prev + 1)
    }

    toast({
      variant: "success",
      title: "Card Created Successfully",
      description: `Your new ${cardType} card "${cardName}" has been created. You can now use it for transactions.`,
    })
  }

  const handleIssueCheckSuccess = (payee: string, amount: string, memo: string, fromAccount: string) => {
    setIssueCheckOpen(false)
    const amountNum = Number.parseFloat(amount)

    // A check draws down whichever account it is written against.
    if (fromAccount === "savings") {
      setSavingsBalance((prev) => Number.parseFloat((prev - amountNum).toFixed(2)))
    } else {
      setCheckingBalance((prev) => Number.parseFloat((prev - amountNum).toFixed(2)))
    }

    const checkNumber = FIRST_CHECK_NUMBER + issuedChecks.length
    const issuedOn = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })

    setIssuedChecks((prev) => [
      { number: checkNumber, payee, amount: amountNum, memo, date: issuedOn, status: "Issued" },
      ...prev,
    ])

    setTransactions((prev) => [
      {
        name: `Check #${checkNumber} to ${payee}`,
        date: issuedOn + " at " + new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
        amount: amountNum,
        type: "debit",
      },
      ...prev,
    ])

    toast({
      variant: "success",
      title: "Check Issued",
      description: `Check #${checkNumber} for $${amount} to ${payee} has been issued from your ${fromAccount} account.`,
    })
  }

  // Export functionality
  const handleExport = (accountType: "checking" | "savings") => {
    const balance = accountType === "checking" ? checkingBalance : savingsBalance
    const accountName = accountType === "checking" ? "Checking" : "Savings"

    const csvContent = `Account Type,Balance,Date\n${accountName},$${balance.toFixed(2)},${new Date().toLocaleDateString()}\n\nTransactions\nName,Date,Amount,Type\n`

    const relevantTransactions = transactions.filter(t =>
      (accountType === "checking" && t.type !== "credit") ||
      (accountType === "savings" && t.type === "credit")
    )

    const transactionsCsv = relevantTransactions.map(t =>
      `${t.name},${t.date},$${t.amount.toFixed(2)},${t.type}`
    ).join("\n")

    const fullCsv = csvContent + transactionsCsv

    const blob = new Blob([fullCsv], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${accountName.toLowerCase()}-account-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)

    toast({
      variant: "success",
      title: "Export Successful",
      description: `Your ${accountName} account data has been downloaded.`,
    })
  }

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    // Combine client-added transactions with the ones loaded from the DB
    let all = [...transactions, ...seedTransactions]

    // Apply filters
    if (filterType !== "all") {
      all = all.filter(t => t.type === filterType)
    }

    if (searchQuery) {
      all = all.filter(t =>
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.date.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Limit to 5 most recent
    return all.slice(0, 5)
  }, [transactions, seedTransactions, filterType, searchQuery])

  // Format currency values
  const formatCurrency = (value: number) => {
    return value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }

  const totalBalance = checkingBalance + savingsBalance
  const estimatedMonthlyInterest = (savingsBalance * ANNUAL_SAVINGS_RATE) / 12
  const estimatedYearlyInterest = savingsBalance * ANNUAL_SAVINGS_RATE

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="gradient-nav border-b border-border shadow-sm">
        <div className="flex h-20 items-center px-6 lg:px-8">
          <MainNav className="mx-0" />
          <div className="ml-auto flex items-center space-x-4">
            <ThemeToggle />
            <UserNav name={user?.name} email={user?.email} initials={user?.initials} />
          </div>
        </div>
      </div>
      <div className="flex-1 space-y-6 p-6 lg:p-8 pt-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-foreground">Welcome Back</h1>
            <p className="text-muted-foreground mt-1">Here's your financial overview</p>
          </div>
          <div className="flex items-center space-x-3">
            <Button
              className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all duration-300"
              onClick={() => setAddMoneyOpen(true)}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Funds
            </Button>
          </div>
        </div>

        {/* Total Balance Card */}
        <Card className="border border-primary/40 shadow-xl bg-gradient-to-br from-card to-secondary text-foreground card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Total Portfolio Value</p>
                <p className="text-5xl font-bold mb-2 text-primary figure-lime">${formatCurrency(totalBalance)}</p>
                <p className="text-sm text-muted-foreground flex items-center">
                  <TrendingUp className="h-4 w-4 mr-1 text-primary" />
                  +12.5% from last month
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Est. interest{" "}
                  <span className="font-semibold text-primary">${formatCurrency(estimatedMonthlyInterest)}</span>/mo
                  {" · "}
                  <span className="font-semibold text-primary">${formatCurrency(estimatedYearlyInterest)}</span>/yr
                  {" "}at {(ANNUAL_SAVINGS_RATE * 100).toFixed(1)}% APY
                </p>
              </div>
              <div className="hidden md:block">
                <div className="w-32 h-32 rounded-full bg-primary/10 border border-primary/30 backdrop-blur-sm flex items-center justify-center">
                  <DollarSign className="h-16 w-16 text-primary" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-card backdrop-blur-sm border border-border shadow-sm">
            <TabsTrigger value="overview" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Overview
            </TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Analytics
            </TabsTrigger>
            <TabsTrigger value="reports" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Reports
            </TabsTrigger>
            <TabsTrigger value="notifications" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Notifications
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Card className="border-border shadow-lg card-hover">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-foreground">Checking Account</CardTitle>
                  <div className="h-10 w-10 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center">
                    <DollarSign className="h-5 w-5 text-primary" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground mb-1">${formatCurrency(checkingBalance)}</div>
                  <p className="text-xs text-muted-foreground">Available Balance</p>
                  <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-xs text-muted-foreground mb-2">Quick Actions</p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-border hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
                        onClick={() => setSendMoneyOpen(true)}
                      >
                        <Send className="mr-2 h-3 w-3" />
                        Send
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-border hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
                        onClick={() => handleExport("checking")}
                      >
                        <Download className="mr-2 h-3 w-3" />
                        Export
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border shadow-lg card-hover">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-foreground">Savings Account</CardTitle>
                  <div className="h-10 w-10 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center">
                    <DollarSign className="h-5 w-5 text-primary" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground mb-1">${formatCurrency(savingsBalance)}</div>
                  <p className="text-xs text-muted-foreground">Available Balance</p>
                  <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-xs text-muted-foreground mb-2">Quick Actions</p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-border hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
                        onClick={() => setSendMoneyOpen(true)}
                      >
                        <Send className="mr-2 h-3 w-3" />
                        Send
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-border hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
                        onClick={() => handleExport("savings")}
                      >
                        <Download className="mr-2 h-3 w-3" />
                        Export
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border shadow-lg card-hover">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-foreground">Virtual Cards</CardTitle>
                  <div className="h-10 w-10 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center">
                    <CreditCard className="h-5 w-5 text-primary" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground mb-1">{activeCards} Active</div>
                  <p className="text-xs text-muted-foreground">+{pendingCards} pending approval</p>
                  <div className="mt-4 pt-4 border-t border-border">
                    <Button
                      className="w-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-md hover:shadow-lg transition-all"
                      onClick={() => setNewCardOpen(true)}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Create New Card
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="border-border shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="text-foreground flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    Checks
                  </CardTitle>
                  <CardDescription className="mt-1">Issue and track paper checks drawn on your accounts</CardDescription>
                </div>
                <Button
                  className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-md hover:shadow-lg transition-all"
                  onClick={() => setIssueCheckOpen(true)}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Issue Check
                </Button>
              </CardHeader>
              <CardContent>
                {issuedChecks.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No checks issued yet. Click "Issue Check" to write your first one.
                  </p>
                ) : (
                  <div className="divide-y divide-border">
                    {issuedChecks.map((check) => (
                      <div key={check.number} className="flex items-center justify-between py-3">
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            #{check.number} · {check.payee}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {check.date}
                            {check.memo ? ` · ${check.memo}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold text-foreground">${formatCurrency(check.amount)}</span>
                          <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs text-primary">
                            {check.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
              <Card className="col-span-4 border-border shadow-lg">
                <CardHeader>
                  <CardTitle className="text-foreground">Financial Overview</CardTitle>
                  <CardDescription>Monthly transaction activity and trends</CardDescription>
                </CardHeader>
                <CardContent className="pl-2">
                  <Overview />
                </CardContent>
              </Card>

              <Card className="col-span-3 border-border shadow-lg">
                <CardHeader>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <CardTitle className="text-foreground">Recent Transactions</CardTitle>
                      <CardDescription className="mt-1">You made {transactions.length + 14} transactions this month.</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="border-border hover:bg-primary hover:text-primary-foreground hover:border-primary"
                        onClick={() => setShowFilter(!showFilter)}
                      >
                        <Filter className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="border-border hover:bg-primary hover:text-primary-foreground hover:border-primary"
                      >
                        <Search className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {showFilter && (
                    <div className="mb-4 space-y-2 p-3 bg-secondary rounded-lg border border-border">
                      <Input
                        placeholder="Search transactions..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="mb-2"
                      />
                      <Select value={filterType} onValueChange={setFilterType}>
                        <SelectTrigger>
                          <SelectValue placeholder="Filter by type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Transactions</SelectItem>
                          <SelectItem value="credit">Deposits</SelectItem>
                          <SelectItem value="debit">Withdrawals</SelectItem>
                          <SelectItem value="transfer">Transfers</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </CardHeader>
                <CardContent>
                  <RecentTransactions allTransactions={filteredTransactions} />
                </CardContent>
                <CardFooter>
                  <Button className="w-full border-border hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors" variant="outline">
                    <ArrowUpRight className="mr-2 h-4 w-4" />
                    View All Transactions
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Card className="border-border shadow-lg card-hover">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-foreground">
                    <LineChart className="h-5 w-5" />
                    Spending Trends
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-muted-foreground">This Month</span>
                        <span className="font-semibold">$12,450</span>
                      </div>
                      <div className="h-2 bg-secondary rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: "75%" }}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-muted-foreground">Last Month</span>
                        <span className="font-semibold">$15,230</span>
                      </div>
                      <div className="h-2 bg-secondary rounded-full overflow-hidden">
                        <div className="h-full bg-muted-foreground rounded-full" style={{ width: "100%" }}></div>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-4">18.3% decrease from last month</p>
                </CardContent>
              </Card>

              <Card className="border-border shadow-lg card-hover">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-foreground">
                    <PieChart className="h-5 w-5" />
                    Category Breakdown
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {[
                      { name: "Business Expenses", amount: "$8,450", color: "bg-chart-1", width: "60%" },
                      { name: "Payments", amount: "$3,200", color: "bg-chart-2", width: "23%" },
                      { name: "Services", amount: "$800", color: "bg-chart-3", width: "6%" },
                    ].map((item, i) => (
                      <div key={i}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-muted-foreground">{item.name}</span>
                          <span className="font-semibold">{item.amount}</span>
                        </div>
                        <div className="h-2 bg-secondary rounded-full overflow-hidden">
                          <div className={`h-full ${item.color} rounded-full`} style={{ width: item.width }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border shadow-lg card-hover">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-foreground">
                    <BarChart3 className="h-5 w-5" />
                    Account Growth
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-foreground mb-1">+12.5%</div>
                      <p className="text-xs text-muted-foreground">Monthly Growth</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Income</p>
                        <p className="text-lg font-semibold text-chart-2">+$45,230</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Expenses</p>
                        <p className="text-lg font-semibold text-destructive">-$12,450</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="border-border shadow-lg">
              <CardHeader>
                <CardTitle className="text-foreground">Detailed Analytics</CardTitle>
                <CardDescription>Comprehensive financial analysis and insights</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 bg-secondary rounded-lg border border-border">
                    <h4 className="font-semibold text-foreground mb-2">Cash Flow Analysis</h4>
                    <p className="text-sm text-muted-foreground">
                      Your account shows positive cash flow with consistent growth. The average monthly
                      transaction volume has increased by 15% compared to the previous quarter.
                    </p>
                  </div>
                  <div className="p-4 bg-secondary rounded-lg border border-border">
                    <h4 className="font-semibold text-foreground mb-2">Investment Opportunities</h4>
                    <p className="text-sm text-muted-foreground">
                      Based on your spending patterns, we recommend exploring our premium investment
                      products to maximize your returns and diversify your portfolio.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reports" className="space-y-6">
            <Card className="border-border shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-foreground">
                  <FileText className="h-5 w-5" />
                  Financial Reports
                </CardTitle>
                <CardDescription>Generate and download comprehensive financial reports</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-4 border border-border rounded-lg hover:border-primary transition-colors cursor-pointer">
                    <h4 className="font-semibold text-foreground mb-2">Monthly Statement</h4>
                    <p className="text-sm text-muted-foreground mb-3">Download your complete monthly account statement</p>
                    <Button variant="outline" size="sm" className="w-full">
                      <Download className="mr-2 h-4 w-4" />
                      Download PDF
                    </Button>
                  </div>
                  <div className="p-4 border border-border rounded-lg hover:border-primary transition-colors cursor-pointer">
                    <h4 className="font-semibold text-foreground mb-2">Transaction History</h4>
                    <p className="text-sm text-muted-foreground mb-3">Export all transactions as CSV</p>
                    <Button variant="outline" size="sm" className="w-full" onClick={() => {
                      const allTransactions = [...transactions, ...Array(14).fill(null).map((_, i) => ({
                        name: `Transaction ${i + 1}`,
                        date: new Date().toLocaleDateString(),
                        amount: Math.random() * 1000,
                        type: Math.random() > 0.5 ? "credit" : "debit"
                      }))]
                      const csv = "Name,Date,Amount,Type\n" + allTransactions.map(t =>
                        `${t.name},${t.date},$${t.amount.toFixed(2)},${t.type}`
                      ).join("\n")
                      const blob = new Blob([csv], { type: "text/csv" })
                      const url = window.URL.createObjectURL(blob)
                      const a = document.createElement("a")
                      a.href = url
                      a.download = `transactions-${new Date().toISOString().split("T")[0]}.csv`
                      a.click()
                      window.URL.revokeObjectURL(url)
                      toast({
                        variant: "success",
                        title: "Report Downloaded",
                        description: "Your transaction history has been exported.",
                      })
                    }}>
                      <Download className="mr-2 h-4 w-4" />
                      Download CSV
                    </Button>
                  </div>
                  <div className="p-4 border border-border rounded-lg hover:border-primary transition-colors cursor-pointer">
                    <h4 className="font-semibold text-foreground mb-2">Tax Summary</h4>
                    <p className="text-sm text-muted-foreground mb-3">Year-to-date tax documentation</p>
                    <Button variant="outline" size="sm" className="w-full">
                      <Download className="mr-2 h-4 w-4" />
                      Download PDF
                    </Button>
                  </div>
                  <div className="p-4 border border-border rounded-lg hover:border-primary transition-colors cursor-pointer">
                    <h4 className="font-semibold text-foreground mb-2">Account Summary</h4>
                    <p className="text-sm text-muted-foreground mb-3">Complete account overview report</p>
                    <Button variant="outline" size="sm" className="w-full">
                      <Download className="mr-2 h-4 w-4" />
                      Download PDF
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6">
            <Card className="border-border shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-foreground">
                  <Bell className="h-5 w-5" />
                  Notifications
                </CardTitle>
                <CardDescription>Stay informed about your account activity</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { title: "Large Transaction Alert", message: "A transaction of $5,000 was processed from your checking account", time: "2 hours ago", type: "alert" },
                    { title: "Card Approved", message: "Your new virtual card has been approved and is ready to use", time: "1 day ago", type: "success" },
                    { title: "Monthly Statement Ready", message: "Your monthly account statement for April is now available", time: "2 days ago", type: "info" },
                    { title: "Security Update", message: "Your account security settings have been updated", time: "3 days ago", type: "info" },
                  ].map((notification, i) => (
                    <div key={i} className="p-4 border border-border rounded-lg hover:border-primary transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-semibold text-foreground mb-1">{notification.title}</h4>
                          <p className="text-sm text-muted-foreground">{notification.message}</p>
                          <p className="text-xs text-muted-foreground mt-2">{notification.time}</p>
                        </div>
                        <div className={`h-2 w-2 rounded-full ml-4 ${notification.type === "alert" ? "bg-destructive" :
                          notification.type === "success" ? "bg-chart-2" : "bg-primary"
                          }`}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="outline" className="w-full">
                  View All Notifications
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      <AddMoneyDialog open={addMoneyOpen} onOpenChange={setAddMoneyOpen} onSuccess={handleAddMoneySuccess} />
      <NewCardDialog open={newCardOpen} onOpenChange={setNewCardOpen} onSuccess={handleNewCardSuccess} />
      <IssueCheckDialog open={issueCheckOpen} onOpenChange={setIssueCheckOpen} onSuccess={handleIssueCheckSuccess} />
      <SendMoneyDialog
        open={sendMoneyOpen}
        onOpenChange={setSendMoneyOpen}
        onSuccess={(amount, recipient, fromAccount, toAccount) => handleSendMoneySuccess(amount, recipient, fromAccount, toAccount)}
      />
      <Toaster />
    </div>
  )
}
