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

interface IssueCheckDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (payee: string, amount: string, memo: string, fromAccount: string) => void
}

export function IssueCheckDialog({ open, onOpenChange, onSuccess }: IssueCheckDialogProps) {
  const [payee, setPayee] = useState("")
  const [amount, setAmount] = useState("")
  const [memo, setMemo] = useState("")
  const [fromAccount, setFromAccount] = useState("checking")
  const [loading, setLoading] = useState(false)

  // Reset the form whenever the dialog closes.
  useEffect(() => {
    if (!open) {
      setPayee("")
      setAmount("")
      setMemo("")
      setFromAccount("checking")
    }
  }, [open])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    // Simulate issuing the check.
    setTimeout(() => {
      setLoading(false)
      onSuccess(payee || "Payee", amount, memo, fromAccount)
    }, 1500)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-foreground">Issue Check</DialogTitle>
          <DialogDescription>Write a paper check drawn on one of your accounts</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="check-from-account">From Account</Label>
              <Select value={fromAccount} onValueChange={setFromAccount}>
                <SelectTrigger id="check-from-account">
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="checking">Checking Account</SelectItem>
                  <SelectItem value="savings">Savings Account</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="check-payee">Pay to the Order of</Label>
              <Input
                id="check-payee"
                placeholder="Enter payee name"
                value={payee}
                onChange={(e) => setPayee(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="check-amount">Amount</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  id="check-amount"
                  placeholder="0.00"
                  className="pl-8"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="check-memo">Memo (optional)</Label>
              <Input
                id="check-memo"
                placeholder="What is this check for?"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-md" disabled={loading}>
              {loading ? "Issuing..." : "Issue Check"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
