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
import {
  type Ticket,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
  mockTickets,
  mockUsers,
  simulateApiCall,
  mockSystemActivity,
} from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { Loader2 } from "lucide-react"

interface TicketFormProps {
  initialData?: Ticket | null
  onSuccess?: () => void
}

export default function TicketForm({ initialData = null, onSuccess }: TicketFormProps) {
  const { user, isAuthenticated, isITStaff, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [formData, setFormData] = useState<Partial<Ticket>>(
    initialData || {
      title: "",
      description: "",
      category: "Hardware",
      priority: "Medium",
      status: "Open",
      assignedTo: undefined,
      assignedToId: undefined,
      resolutionNotes: undefined,
    },
  )
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isITStaff)) {
      router.replace("/login")
    }
  }, [isAuthenticated, isITStaff, authLoading, router])

  useEffect(() => {
    if (initialData) {
      setFormData(initialData)
    }
  }, [initialData])

  if (authLoading || !isAuthenticated || !isITStaff) {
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

  const handleAssignedToChange = (value: string) => {
    setFormData((prev) => ({ ...prev, assignedToId: value }))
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
      status: (formData.status || "Open") as TicketStatus,
      reportedBy: initialData?.reportedBy || user.name,
      reportedById: initialData?.reportedById || user.id,
      department: initialData?.department || user.department,
      createdAt: initialData?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      assignedTo: formData.assignedTo || undefined,
      assignedToId: formData.assignedToId || undefined,
      resolutionNotes: formData.resolutionNotes || undefined,
      resolvedAt: formData.resolvedAt || undefined,
      closedAt: formData.closedAt || undefined,
      comments: initialData?.comments || [],
    }

    try {
      if (initialData) {
        // Update existing ticket
        const index = mockTickets.findIndex((t) => t.id === initialData.id)
        if (index !== -1) {
          mockTickets[index] = newTicket
        }
        mockSystemActivity.push({
          id: `ACT${String(mockSystemActivity.length + 1).padStart(3, "0")}`,
          userId: user.id,
          userName: user.name,
          action: "Ticket Update",
          details: `Updated ticket ${newTicket.id} (${newTicket.title}).`,
          timestamp: new Date().toISOString(),
          category: "ticket",
        })
        toast({ title: "Ticket Updated", description: `Ticket ${newTicket.id} has been updated.` })
      } else {
        // Add new ticket
        mockTickets.push(newTicket)
        mockSystemActivity.push({
          id: `ACT${String(mockSystemActivity.length + 1).padStart(3, "0")}`,
          userId: user.id,
          userName: user.name,
          action: "Ticket Creation",
          details: `Created new ticket ${newTicket.id} (${newTicket.title}).`,
          timestamp: new Date().toISOString(),
          category: "ticket",
        })
        toast({ title: "Ticket Created", description: `New ticket ${newTicket.id} has been added.` })
      }
      await simulateApiCall(newTicket)
      onSuccess?.()
      router.push("/it/tickets")
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${initialData ? "update" : "create"} ticket.`,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const itStaffUsers = mockUsers.filter((u) => u.role === "it_technician" || u.role === "admin")

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>{initialData ? "Edit Ticket" : "Create New Ticket"}</CardTitle>
        <CardDescription>
          {initialData
            ? "Update the details of this support ticket."
            : "Fill in the details to create a new support ticket."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={formData.title || ""}
              onChange={handleChange}
              placeholder="Brief summary of the issue"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description || ""}
              onChange={handleChange}
              placeholder="Detailed description of the problem"
              className="min-h-[100px]"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={formData.category as string}
                onValueChange={(value) => handleSelectChange("category", value)}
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
                value={formData.priority as string}
                onValueChange={(value) => handleSelectChange("priority", value)}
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
          </div>

          {isITStaff && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status as string}
                  onValueChange={(value) => handleSelectChange("status", value)}
                >
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {["Open", "In Progress", "Resolved", "Closed", "Reopened", "Pending User"].map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="assignedToId">Assigned To</Label>
                <Select value={formData.assignedToId || "Unassigned"} onValueChange={handleAssignedToChange}>
                  <SelectTrigger id="assignedToId">
                    <SelectValue placeholder="Select technician (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Unassigned">Unassigned</SelectItem>
                    {itStaffUsers.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} ({u.role === "admin" ? "Admin" : "Technician"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {formData.status === "Resolved" && (
            <div className="space-y-2">
              <Label htmlFor="resolutionNotes">Resolution Notes</Label>
              <Textarea
                id="resolutionNotes"
                value={formData.resolutionNotes || ""}
                onChange={handleChange}
                placeholder="Notes on how the issue was resolved"
                className="min-h-[100px]"
              />
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> {initialData ? "Saving..." : "Creating..."}
              </>
            ) : initialData ? (
              "Save Changes"
            ) : (
              "Submit Ticket"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
