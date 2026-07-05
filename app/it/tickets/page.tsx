"use client"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  getTickets,
  getUsers,
  updateTicket,
  logActivity,
  formatTicketNumber,
  createNotification,
  type DatabaseTicket,
  type DatabaseUser,
} from "@/lib/database"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { TicketIcon, PlusCircle, Loader2 } from "lucide-react"
import Link from "next/link"
import { toast } from "@/hooks/use-toast"

export default function ITTicketsPage() {
  const { user, isAuthenticated, isITStaff, isLoading } = useAuth()
  const router = useRouter()
  const [tickets, setTickets] = useState<DatabaseTicket[]>([])
  const [itStaffUsers, setItStaffUsers] = useState<DatabaseUser[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState<DatabaseTicket["status"] | "All">("All")
  const [filterPriority, setFilterPriority] = useState<DatabaseTicket["priority"] | "All">("All")
  const [filterCategory, setFilterCategory] = useState<string | "All">("All")
  const [filterAssignedTo, setFilterAssignedTo] = useState<string | "All">("All")
  const [isUpdatingTicket, setIsUpdatingTicket] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isITStaff)) {
      router.replace("/login")
    } else if (!isLoading && isAuthenticated && isITStaff) {
      loadData()
    }
  }, [isAuthenticated, isITStaff, isLoading, router])

  const loadData = async () => {
    try {
      setLoading(true)
      const [ticketsData, usersData] = await Promise.all([getTickets(), getUsers()])
      setTickets(ticketsData)
      const itUsers = usersData.filter((u) => u.role === "it_technician" || u.role === "it_admin")
      setItStaffUsers(itUsers)
    } catch (error) {
      console.error("[v0] Error loading IT tickets data:", error)
    } finally {
      setLoading(false)
    }
  }

  if (isLoading || !isAuthenticated || !isITStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <p>Loading IT tickets...</p>
        </div>
      </div>
    )
  }

  const handleAssignTicket = async (ticketId: string, assignedToId: string | undefined) => {
    setIsUpdatingTicket(true)
    const targetTicket = tickets.find((t) => t.id === ticketId)
    if (!targetTicket) {
      toast({ title: "Error", description: "Ticket not found.", variant: "destructive" })
      setIsUpdatingTicket(false)
      return
    }

    try {
      const success = await updateTicket(ticketId, {
        assigned_to: assignedToId === "Unassigned" ? null : assignedToId,
        status: assignedToId && assignedToId !== "Unassigned" ? "in_progress" : "open",
      })

      if (success) {
        await logActivity({
          user_id: user?.id,
          action: "Ticket Assigned",
          resource_type: "ticket",
          resource_id: ticketId,
          details: { assigned_to: assignedToId },
        })

        if (assignedToId && assignedToId !== "Unassigned" && assignedToId !== user?.id) {
          await createNotification({
            user_id: assignedToId,
            message: `You've been assigned ticket ${formatTicketNumber(targetTicket.ticket_number)}: ${targetTicket.title}`,
            type: "info",
            category: "ticket",
            action_url: `/tickets/${ticketId}`,
          })
        }

        // Refresh tickets
        await loadData()

        const assignedUser = itStaffUsers.find((u) => u.id === assignedToId)
        toast({
          title: "Ticket Assigned",
          description: `Ticket ${ticketId} assigned to ${assignedUser?.name || "Unassigned"}.`,
        })
      } else {
        throw new Error("Failed to assign ticket")
      }
    } catch (error) {
      console.error("[v0] Error assigning ticket:", error)
      toast({ title: "Error", description: "Failed to assign ticket.", variant: "destructive" })
    } finally {
      setIsUpdatingTicket(false)
    }
  }

  const handleUpdateTicketStatus = async (ticketId: string, newStatus: DatabaseTicket["status"]) => {
    setIsUpdatingTicket(true)

    try {
      const success = await updateTicket(ticketId, {
        status: newStatus,
        resolved_at: newStatus === "resolved" ? new Date().toISOString() : null,
      })

      if (success) {
        await logActivity({
          user_id: user?.id,
          action: "Ticket Status Updated",
          resource_type: "ticket",
          resource_id: ticketId,
          details: { status: newStatus },
        })

        // Refresh tickets
        await loadData()

        toast({
          title: "Ticket Status Updated",
          description: `Ticket ${ticketId} status changed to ${newStatus}.`,
        })
      } else {
        throw new Error("Failed to update ticket status")
      }
    } catch (error) {
      console.error("[v0] Error updating ticket status:", error)
      toast({ title: "Error", description: "Failed to update ticket status.", variant: "destructive" })
    } finally {
      setIsUpdatingTicket(false)
    }
  }

  const filteredTickets = tickets.filter((ticket) => {
    const matchesSearch =
      ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ticket.requester?.name && ticket.requester.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (ticket.requester?.department && ticket.requester.department.toLowerCase().includes(searchTerm.toLowerCase())) ||
      formatTicketNumber(ticket.ticket_number).toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = filterStatus === "All" || ticket.status === filterStatus
    const matchesPriority = filterPriority === "All" || ticket.priority === filterPriority
    const matchesCategory = filterCategory === "All" || ticket.category === filterCategory
    const matchesAssignedTo = filterAssignedTo === "All" || ticket.assigned_to === filterAssignedTo

    return matchesSearch && matchesStatus && matchesPriority && matchesCategory && matchesAssignedTo
  })

  const getPriorityBadgeVariant = (priority: DatabaseTicket["priority"]) => {
    switch (priority) {
      case "urgent":
        return "destructive"
      case "high":
        return "default"
      case "medium":
        return "secondary"
      case "low":
        return "outline"
      default:
        return "outline"
    }
  }

  const getStatusBadgeVariant = (status: DatabaseTicket["status"]) => {
    switch (status) {
      case "open":
        return "destructive"
      case "in_progress":
        return "default"
      case "resolved":
        return "secondary"
      case "closed":
        return "outline"
      default:
        return "outline"
    }
  }

  return (
    <div className="flex flex-col w-full min-h-screen bg-gray-50">
      <MainNav />
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
              <TicketIcon className="w-8 h-8 text-blue-600" />
              IT Ticket Management
            </h1>
            <p className="text-gray-600">Manage and resolve support tickets from employees</p>
          </div>
          <Link href="/it/tickets/new">
            <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
              <PlusCircle className="w-4 h-4 mr-2" />
              Create New Ticket
            </Button>
          </Link>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>All Tickets</CardTitle>
            <CardDescription>Overview of all support tickets in the system.</CardDescription>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
              <div>
                <Label htmlFor="search">Search Tickets</Label>
                <Input
                  id="search"
                  placeholder="Search by title, description, reporter..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="filterStatus">Status</Label>
                <Select
                  value={filterStatus}
                  onValueChange={(value: DatabaseTicket["status"] | "All") => setFilterStatus(value)}
                >
                  <SelectTrigger id="filterStatus" className="mt-1">
                    <SelectValue placeholder="Filter by Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Statuses</SelectItem>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="filterPriority">Priority</Label>
                <Select
                  value={filterPriority}
                  onValueChange={(value: DatabaseTicket["priority"] | "All") => setFilterPriority(value)}
                >
                  <SelectTrigger id="filterPriority" className="mt-1">
                    <SelectValue placeholder="Filter by Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Priorities</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="filterAssignedTo">Assigned To</Label>
                <Select value={filterAssignedTo} onValueChange={(value: string | "All") => setFilterAssignedTo(value)}>
                  <SelectTrigger id="filterAssignedTo" className="mt-1">
                    <SelectValue placeholder="Filter by Assignee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Staff</SelectItem>
                    <SelectItem value="Unassigned">Unassigned</SelectItem>
                    {itStaffUsers.map((itUser) => (
                      <SelectItem key={itUser.id} value={itUser.id}>
                        {itUser.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span>Loading tickets...</span>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Reporter</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Created At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTickets.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-4 text-muted-foreground">
                        No tickets found matching your criteria.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredTickets.map((ticket) => (
                      <TableRow key={ticket.id}>
                        <TableCell className="font-medium">{formatTicketNumber(ticket.ticket_number)}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{ticket.title}</TableCell>
                        <TableCell>{ticket.requester?.name || "N/A"}</TableCell>
                        <TableCell>{ticket.requester?.department || "N/A"}</TableCell>
                        <TableCell>{ticket.category || "N/A"}</TableCell>
                        <TableCell>
                          <Badge variant={getPriorityBadgeVariant(ticket.priority)}>
                            {ticket.priority.charAt(0).toUpperCase() + ticket.priority.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(ticket.status)}>
                            {ticket.status.replace("_", " ").charAt(0).toUpperCase() +
                              ticket.status.replace("_", " ").slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={ticket.assigned_to || "Unassigned"}
                            onValueChange={(value) =>
                              handleAssignTicket(ticket.id, value === "Unassigned" ? undefined : value)
                            }
                            disabled={isUpdatingTicket}
                          >
                            <SelectTrigger className="w-[140px] h-8">
                              <SelectValue placeholder="Assign" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Unassigned">Unassigned</SelectItem>
                              {itStaffUsers.map((itUser) => (
                                <SelectItem key={itUser.id} value={itUser.id}>
                                  {itUser.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>{new Date(ticket.created_at).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Link href={`/tickets/${ticket.id}`}>
                              <Button variant="outline" size="sm">
                                View
                              </Button>
                            </Link>
                            <Select
                              value={ticket.status}
                              onValueChange={(value: DatabaseTicket["status"]) =>
                                handleUpdateTicketStatus(ticket.id, value)
                              }
                              disabled={isUpdatingTicket}
                            >
                              <SelectTrigger className="w-[120px] h-8">
                                <SelectValue placeholder="Update Status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="open">Open</SelectItem>
                                <SelectItem value="in_progress">In Progress</SelectItem>
                                <SelectItem value="resolved">Resolved</SelectItem>
                                <SelectItem value="closed">Closed</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
