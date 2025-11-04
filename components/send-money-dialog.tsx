"use client"

import type React from "react"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Building, User } from "lucide-react"

interface SendMoneyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (amount: string, recipient: string, fromAccount?: string, toAccount?: string) => void
}

// Update the SendMoneyDialog component to include account selection
export function SendMoneyDialog({ open, onOpenChange, onSuccess }: SendMoneyDialogProps) {
  const [amount, setAmount] = useState("")
  const [loading, setLoading] = useState(false)
  const [transferType, setTransferType] = useState("ach")
  const [recipient, setRecipient] = useState("")
  const [fromAccount, setFromAccount] = useState("checking")
  const [toAccount, setToAccount] = useState("savings")
  const [activeTab, setActiveTab] = useState("external")

  // Reset form when dialog closes
  useEffect(() => {
    if (!open) {
      setAmount("")
      setRecipient("")
      setFromAccount("checking")
      setToAccount("savings")
      setTransferType("ach")
      setActiveTab("external")
    }
  }, [open])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    // Simulate API call
    setTimeout(() => {
      setLoading(false)

      // For external transfers, use the selected account
      if (activeTab === "external") {
        // Ensure we use the current fromAccount state value
        const account = fromAccount || "checking"
        onSuccess(amount, recipient || "recipient", account)
      } else {
        // For internal transfers, we're moving money between accounts
        const from = fromAccount || "checking"
        const to = toAccount || "savings"
        onSuccess(amount, `Internal Transfer to ${to === "checking" ? "Checking" : "Savings"}`, from, to)
      }
    }, 1500)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-[#1B365D]">Send Money</DialogTitle>
          <DialogDescription>Transfer funds to individuals or businesses</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="external" value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-gray-100">
            <TabsTrigger value="external" className="data-[state=active]:bg-white">
              External Transfer
            </TabsTrigger>
            <TabsTrigger value="internal" className="data-[state=active]:bg-white">
              Between Accounts
            </TabsTrigger>
          </TabsList>
          <TabsContent value="external">
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>Recipient Type</Label>
                  <div className="flex space-x-4">
                    <Button
                      type="button"
                      variant={transferType === "ach" ? "default" : "outline"}
                      className={transferType === "ach" ? "bg-gradient-to-r from-[#1B365D] to-[#2C5282] hover:from-[#2C5282] hover:to-[#3d6ba0] text-white" : ""}
                      onClick={() => setTransferType("ach")}
                    >
                      <Building className="mr-2 h-4 w-4" />
                      Business
                    </Button>
                    <Button
                      type="button"
                      variant={transferType === "wire" ? "default" : "outline"}
                      className={transferType === "wire" ? "bg-gradient-to-r from-[#1B365D] to-[#2C5282] hover:from-[#2C5282] hover:to-[#3d6ba0] text-white" : ""}
                      onClick={() => setTransferType("wire")}
                    >
                      <User className="mr-2 h-4 w-4" />
                      Individual
                    </Button>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="from-account-external">From Account</Label>
                  <Select value={fromAccount} onValueChange={setFromAccount}>
                    <SelectTrigger id="from-account-external">
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="checking">Checking Account</SelectItem>
                      <SelectItem value="savings">Savings Account</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="recipient">Recipient Name</Label>
                  <Input
                    id="recipient"
                    placeholder="Enter recipient name"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="account">Account Number</Label>
                  <Input id="account" placeholder="Enter account number" required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="routing">Routing Number</Label>
                  <Input id="routing" placeholder="Enter routing number" required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="send-amount">Amount</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                    <Input
                      id="send-amount"
                      placeholder="0.00"
                      className="pl-8"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-gradient-to-r from-[#1B365D] to-[#2C5282] hover:from-[#2C5282] hover:to-[#3d6ba0] text-white shadow-md" disabled={loading}>
                  {loading ? "Processing..." : "Send Money"}
                </Button>
              </DialogFooter>
            </form>
          </TabsContent>
          <TabsContent value="internal">
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="from-account">From Account</Label>
                  <Select value={fromAccount} onValueChange={setFromAccount}>
                    <SelectTrigger id="from-account">
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="checking">Checking Account</SelectItem>
                      <SelectItem value="savings">Savings Account</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="to-account">To Account</Label>
                  <Select value={toAccount} onValueChange={setToAccount}>
                    <SelectTrigger id="to-account">
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="checking">Checking Account</SelectItem>
                      <SelectItem value="savings">Savings Account</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="transfer-amount">Amount</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                    <Input
                      id="transfer-amount"
                      placeholder="0.00"
                      className="pl-8"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-gradient-to-r from-[#1B365D] to-[#2C5282] hover:from-[#2C5282] hover:to-[#3d6ba0] text-white shadow-md" disabled={loading}>
                  {loading ? "Processing..." : "Transfer Funds"}
                </Button>
              </DialogFooter>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

