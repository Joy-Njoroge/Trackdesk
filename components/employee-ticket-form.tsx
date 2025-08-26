"use client"

import type React from "react"
import { mockUsers } from "@/lib/data" // Import mockUsers

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "@/hooks/use-toast"
import {
  type Ticket,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
  mockTickets,
  simulateApiCall,
  mockSystemActivity,
  mockNotifications,
} from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { Loader2 } from "lucide-react"

interface EmployeeTicketFormProps {
  initialData?: Ticket | null
  onSuccess?: () => void
}

export default function EmployeeTicketForm({ initialData = null, onSuccess }: EmployeeTicketFormProps) {
  const router = useRouter()
  const { user, isAuthenticated, isEmployee, isLoading: authLoading } = useAuth()
  const [formData, setFormData] = useState<Partial<Ticket>>(
    initialData || {
      title: "",
      description: "",
      category: "Hardware",
      priority: "Medium",
    },
  )
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isEmployee)) {
      router.replace("/login")
    }
  }, [isAuthenticated, isEmployee, authLoading, router])

  useEffect(() => {
    if (initialData) {
      setFormData(initialData)
    }
  }, [initialData])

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

  const handleSelectChange = (id: keyof Ticket, value: string) => {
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

    const newTicket: Ticket = {
      id: initialData?.id || `TKT${String(mockTickets.length + 1).padStart(3, "0")}`,
      title: formData.title || "",
      description: formData.description || "",
      category: (formData.category || "Hardware") as TicketCategory,
      priority: (formData.priority || "Medium") as TicketPriority,
      status: (formData.status || "Open") as TicketStatus, // Default status for new tickets
      reportedBy: user.name,
      reportedById: user.id,
      department: user.department,
      createdAt: initialData?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      assignedTo: initialData?.assignedTo || undefined,
      assignedToId: initialData?.assignedToId || undefined,
      resolutionNotes: initialData?.resolutionNotes || undefined,
      resolvedAt: initialData?.resolvedAt || undefined,
      closedAt: initialData?.closedAt || undefined,
      comments: initialData?.comments || [],
    }

    try {
      if (initialData) {
        // Update existing ticket (less common for employee form, but possible for drafts)
        const index = mockTickets.findIndex((t) => t.id === initialData.id)
        if (index !== -1) {
          mockTickets[index] = newTicket
        }
        mockSystemActivity.push({
          id: `ACT${String(mockSystemActivity.length + 1).padStart(3, "0")}`,
          userId: user.id,
          userName: user.name,
          action: "Ticket Update (Employee)",
          details: `Employee ${user.name} updated ticket ${newTicket.id} (${newTicket.title}).`,
          timestamp: new Date().toISOString(),
          category: "ticket",
        })
        toast({ title: "Ticket Updated", description: `Ticket ${newTicket.id} has been updated.` })
      } else {
        // Add new ticket
        mockTickets.push(newTicket)
        mockNotifications.push({
          id: `NOTIF${String(mockNotifications.length + 1).padStart(3, "0")}`,
          userId: mockUsers.find((u) => u.role === "admin" || u.role === "it_technician")?.id || "USR001", // Notify an IT staff
          message: `New ticket ${newTicket.id} from ${user.name} (${newTicket.title}).`,
          type: "info",
          read: false,
          createdAt: new Date().toISOString(),
          category: "ticket",
          actionUrl: `/it/tickets/${newTicket.id}`,
        })
        mockSystemActivity.push({
          id: `ACT${String(mockSystemActivity.length + 1).padStart(3, "0")}`,
          userId: user.id,
          userName: user.name,
          action: "Ticket Creation (Employee)",
          details: `Employee ${user.name} created new ticket ${newTicket.id} (${newTicket.title}).`,
          timestamp: new Date().toISOString(),
          category: "ticket",
        })
        toast({ title: "Ticket Submitted", description: `Your ticket ${newTicket.id} has been submitted.` })
      }
      await simulateApiCall(newTicket)
      onSuccess?.()
      router.push("/employee/tickets")
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${initialData ? "update" : "submit"} ticket.`,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle>{initialData ? "View Ticket Details" : "Submit New Support Ticket"}</CardTitle>
        <CardDescription>
          {initialData ? `Details for ticket ${initialData?.id}.` : "Fill in the details for your support request."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 col-span-full">
            <Label htmlFor="title">Subject</Label>
            <Input
              id="title"
              value={formData.title || ""}
              onChange={handleChange}
              required={!initialData}
              readOnly={!!initialData}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select
              value={formData.category || "Hardware"}
              onValueChange={(value) => handleSelectChange("category", value as TicketCategory)}
              disabled={!!initialData}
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
              value={formData.priority || "Medium"}
              onValueChange={(value) => handleSelectChange("priority", value as TicketPriority)}
              disabled={!!initialData}
            >
              <SelectTrigger id="priority">
                <SelectValue placeholder="Select priority" />
              </SelectTrigger>
              <SelectContent>
                {["Low", "Medium", "High", "Critical"].map((priority) => (
                  <SelectItem key={priority} value={priority}>
                    {priority}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {/* Removed Asset ID selection for simplicity in employee form, can be added back if needed */}
          {initialData && (
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Input id="status" value={formData.status || ""} readOnly />
            </div>
          )}
          <div className="space-y-2 col-span-full">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description || ""}
              onChange={handleChange}
              className="min-h-[100px]"
              required={!initialData}
              readOnly={!!initialData}
            />
          </div>
          {initialData && formData.resolutionNotes && (
            <div className="space-y-2 col-span-full">
              <Label htmlFor="resolutionNotes">Resolution Notes (IT)</Label>
              <Textarea id="resolutionNotes" value={formData.resolutionNotes || ""} readOnly className="min-h-[80px]" />
            </div>
          )}
          <div className="col-span-full flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Back
            </Button>
            {!initialData && (
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...
                  </>
                ) : (
                  "Submit Ticket"
                )}
              </Button>
            )}
            {initialData && initialData.status !== "Closed" && initialData.status !== "Resolved" && (
              <Button
                type="button"
                onClick={() => {
                  setFormData((prev) => ({ ...prev, status: "Closed" }))
                  handleSubmit(new Event("submit") as unknown as React.FormEvent)
                }}
                disabled={loading}
                variant="destructive"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Closing...
                  </>
                ) : (
                  "Close Ticket"
                )}
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
