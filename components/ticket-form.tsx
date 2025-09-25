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
  createTicket,
  updateTicket,
  getUsers,
  logActivity,
  type DatabaseTicket,
  type DatabaseUser,
} from "@/lib/database"
import { useAuth } from "@/lib/auth"
import { Loader2 } from "lucide-react"

interface TicketFormProps {
  initialData?: DatabaseTicket | null
  onSuccess?: () => void
}

export default function TicketForm({ initialData = null, onSuccess }: TicketFormProps) {
  const { user, isAuthenticated, isITStaff, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [formData, setFormData] = useState<Partial<DatabaseTicket>>({
    title: initialData?.title || "",
    description: initialData?.description || "",
    category: initialData?.category || "Hardware",
    priority: initialData?.priority || "medium",
    status: initialData?.status || "open",
    assigned_to: initialData?.assigned_to || undefined,
  })
  const [loading, setLoading] = useState(false)
  const [itStaffUsers, setItStaffUsers] = useState<DatabaseUser[]>([])

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isITStaff)) {
      router.replace("/login")
    }
  }, [isAuthenticated, isITStaff, authLoading, router])

  useEffect(() => {
    const loadItStaff = async () => {
      const users = await getUsers()
      const itUsers = users.filter((u) => u.role === "it_technician" || u.role === "it_admin")
      setItStaffUsers(itUsers)
    }
    loadItStaff()
  }, [])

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

  const handleSelectChange = (id: keyof DatabaseTicket, value: string) => {
    setFormData((prev) => ({ ...prev, [id]: value }))
  }

  const handleAssignedToChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      assigned_to: value === "Unassigned" ? null : value,
    }))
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
      if (initialData) {
        const success = await updateTicket(initialData.id, {
          title: formData.title || "",
          description: formData.description || "",
          category: formData.category || "Hardware",
          priority: (formData.priority as "low" | "medium" | "high" | "urgent") || "medium",
          status: (formData.status as "open" | "in_progress" | "resolved" | "closed") || "open",
          assigned_to: formData.assigned_to || null,
          resolved_at: formData.status === "resolved" ? new Date().toISOString() : null,
        })

        if (success) {
          await logActivity({
            user_id: user.id,
            action: "Ticket Updated",
            resource_type: "ticket",
            resource_id: initialData.id,
            details: { title: formData.title, status: formData.status },
          })
          toast({ title: "Ticket Updated", description: `Ticket has been updated successfully.` })
        } else {
          throw new Error("Failed to update ticket")
        }
      } else {
        const newTicket = await createTicket({
          title: formData.title || "",
          description: formData.description || "",
          category: formData.category || "Hardware",
          priority: (formData.priority as "low" | "medium" | "high" | "urgent") || "medium",
          status: "open",
          requester_id: user.id,
          assigned_to: formData.assigned_to || null,
          asset_id: null,
        })

        if (newTicket) {
          await logActivity({
            user_id: user.id,
            action: "Ticket Created",
            resource_type: "ticket",
            resource_id: newTicket.id,
            details: { title: newTicket.title, category: newTicket.category },
          })
          toast({ title: "Ticket Created", description: `New ticket has been created successfully.` })
        } else {
          throw new Error("Failed to create ticket")
        }
      }

      onSuccess?.()
      router.push("/it/tickets")
    } catch (error) {
      console.error("[v0] Ticket form error:", error)
      toast({
        title: "Error",
        description: `Failed to ${initialData ? "update" : "create"} ticket.`,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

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
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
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
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="assigned_to">Assigned To</Label>
                <Select value={formData.assigned_to || "Unassigned"} onValueChange={handleAssignedToChange}>
                  <SelectTrigger id="assigned_to">
                    <SelectValue placeholder="Select technician (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Unassigned">Unassigned</SelectItem>
                    {itStaffUsers.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} ({u.role === "it_admin" ? "Admin" : "Technician"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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
