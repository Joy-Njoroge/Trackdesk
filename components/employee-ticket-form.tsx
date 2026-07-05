"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "@/hooks/use-toast"
import { createTicket, logActivity } from "@/lib/database"
import { useAuth } from "@/lib/auth"
import { Loader2 } from "lucide-react"

interface EmployeeTicketFormProps {
  onSuccess?: () => void
}

export default function EmployeeTicketForm({ onSuccess }: EmployeeTicketFormProps) {
  const router = useRouter()
  const { user, isAuthenticated, isEmployee, isLoading: authLoading } = useAuth()
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "Hardware",
    priority: "medium" as "low" | "medium" | "high" | "urgent",
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isEmployee)) {
      router.replace("/login")
    }
  }, [isAuthenticated, isEmployee, authLoading, router])

  if (authLoading || !isAuthenticated || !isEmployee) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading ticket form...</p>
      </div>
    )
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target
    setFormData((prev) => ({ ...prev, [id]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    if (!user) {
      toast({ title: "Error", description: "User not authenticated.", variant: "destructive" })
      setLoading(false)
      return
    }

    try {
      const newTicket = await createTicket({
        title: formData.title,
        description: formData.description,
        category: formData.category,
        priority: formData.priority,
        status: "open",
        requester_id: user.id,
        assigned_to: null,
        asset_id: null,
      })

      if (!newTicket) {
        throw new Error("Failed to create ticket")
      }

      await logActivity({
        user_id: user.id,
        action: "Ticket Created",
        resource_type: "ticket",
        resource_id: newTicket.id,
        details: { title: newTicket.title, category: newTicket.category },
      })

      toast({ title: "Ticket Submitted", description: "Your ticket has been submitted." })
      onSuccess?.()
      router.push("/employee/tickets")
    } catch (error) {
      console.error("[v0] Employee ticket form error:", error)
      toast({
        title: "Error",
        description: "Failed to submit ticket.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle>Submit New Support Ticket</CardTitle>
        <CardDescription>Fill in the details for your support request.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 col-span-full">
            <Label htmlFor="title">Subject</Label>
            <Input id="title" value={formData.title} onChange={handleChange} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select
              value={formData.category}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, category: value }))}
            >
              <SelectTrigger id="category">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {["Hardware", "Software", "Network", "Access", "Other"].map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="priority">Priority</Label>
            <Select
              value={formData.priority}
              onValueChange={(value: "low" | "medium" | "high" | "urgent") =>
                setFormData((prev) => ({ ...prev, priority: value }))
              }
            >
              <SelectTrigger id="priority">
                <SelectValue placeholder="Select priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 col-span-full">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={handleChange}
              className="min-h-[100px]"
              required
            />
          </div>
          <div className="col-span-full flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Back
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...
                </>
              ) : (
                "Submit Ticket"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
