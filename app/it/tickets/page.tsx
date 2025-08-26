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
  mockTickets,
  mockUsers,
  type Ticket,
  type TicketStatus,
  type TicketPriority,
  type TicketCategory,
  simulateApiCall,
} from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { TicketIcon, PlusCircle } from "lucide-react"
import Link from "next/link"
import { toast } from "@/hooks/use-toast"

export default function ITTicketsPage() {
  const { user, isAuthenticated, isITStaff, isLoading } = useAuth()
  const router = useRouter()
  const [tickets, setTickets] = useState<Ticket[]>(mockTickets)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState<TicketStatus | "All">("All")
  const [filterPriority, setFilterPriority] = useState<TicketPriority | "All">("All")
  const [filterCategory, setFilterCategory] = useState<TicketCategory | "All">("All")
  const [filterAssignedTo, setFilterAssignedTo] = useState<string | "All">("All")
  const [isUpdatingTicket, setIsUpdatingTicket] = useState(false)

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isITStaff)) {
      router.replace("/login")
    }
  }, [isAuthenticated, isITStaff, isLoading, router])

  if (isLoading || !isAuthenticated || !isITStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading IT tickets...</p>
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

    const assignedUser = assignedToId ? mockUsers.find((u) => u.id === assignedToId) : undefined
    const updatedTicket = {
      ...targetTicket,
      assignedToId: assignedUser?.id,
      assignedTo: assignedUser?.name,
      status: assignedUser ? ("In Progress" as TicketStatus) : ("Open" as TicketStatus), // Set to In Progress if assigned, else Open
      updatedAt: new Date().toISOString(),
    }

    try {
      const index = mockTickets.findIndex((t) => t.id === ticketId)
      if (index !== -1) {
        mockTickets[index] = updatedTicket
      }
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? updatedTicket : t)))
      await simulateApiCall(updatedTicket)
      toast({
        title: "Ticket Assigned",
        description: `Ticket ${ticketId} assigned to ${assignedUser?.name || "Unassigned"}.`,
      })
    } catch (error) {
      toast({ title: "Error", description: "Failed to assign ticket.", variant: "destructive" })
    } finally {
      setIsUpdatingTicket(false)
    }
  }

  const handleUpdateTicketStatus = async (ticketId: string, newStatus: TicketStatus) => {
    setIsUpdatingTicket(true)
    const targetTicket = tickets.find((t) => t.id === ticketId)
    if (!targetTicket) {
      toast({ title: "Error", description: "Ticket not found.", variant: "destructive" })
      setIsUpdatingTicket(false)
      return
    }

    const updatedTicket = {
      ...targetTicket,
      status: newStatus,
      updatedAt: new Date().toISOString(),
      resolvedAt: newStatus === "Resolved" ? new Date().toISOString() : targetTicket.resolvedAt,
      closedAt: newStatus === "Closed" ? new Date().toISOString() : targetTicket.closedAt,
    }

    try {
      const index = mockTickets.findIndex((t) => t.id === ticketId)
      if (index !== -1) {
        mockTickets[index] = updatedTicket
      }
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? updatedTicket : t)))
      await simulateApiCall(updatedTicket)
      toast({
        title: "Ticket Status Updated",
        description: `Ticket ${ticketId} status changed to ${newStatus}.`,
      })
    } catch (error) {
      toast({ title: "Error", description: "Failed to update ticket status.", variant: "destructive" })
    } finally {
      setIsUpdatingTicket(false)
    }
  }

  const filteredTickets = tickets.filter((ticket) => {
    const matchesSearch =
      ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.reportedBy.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.id.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = filterStatus === "All" || ticket.status === filterStatus
    const matchesPriority = filterPriority === "All" || ticket.priority === filterPriority
    const matchesCategory = filterCategory === "All" || ticket.category === filterCategory
    const matchesAssignedTo = filterAssignedTo === "All" || ticket.assignedToId === filterAssignedTo

    return matchesSearch && matchesStatus && matchesPriority && matchesCategory && matchesAssignedTo
  })

  const getPriorityBadgeVariant = (priority: Ticket["priority"]) => {
    switch (priority) {
      case "Critical":
        return "destructive"
      case "High":
        return "default"
      case "Medium":
        return "secondary"
      case "Low":
        return "outline"
      default:
        return "outline"
    }
  }

  const getStatusBadgeVariant = (status: Ticket["status"]) => {
    switch (status) {
      case "Open":
        return "destructive"
      case "In Progress":
        return "default"
      case "Pending User":
        return "secondary"
      case "Resolved":
        return "success"
      case "Closed":
        return "outline"
      case "Reopened":
        return "warning"
      default:
        return "outline"
    }
  }

  const itStaffUsers = mockUsers.filter((u) => u.role === "it_technician" || u.role === "admin")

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
                <Select value={filterStatus} onValueChange={(value: TicketStatus | "All") => setFilterStatus(value)}>
                  <SelectTrigger id="filterStatus" className="mt-1">
                    <SelectValue placeholder="Filter by Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Statuses</SelectItem>
                    <SelectItem value="Open">Open</SelectItem>
                    <SelectItem value="In Progress">In Progress</SelectItem>
                    <SelectItem value="Pending User">Pending User</SelectItem>
                    <SelectItem value="Resolved">Resolved</SelectItem>
                    <SelectItem value="Closed">Closed</SelectItem>
                    <SelectItem value="Reopened">Reopened</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="filterPriority">Priority</Label>
                <Select
                  value={filterPriority}
                  onValueChange={(value: TicketPriority | "All") => setFilterPriority(value)}
                >
                  <SelectTrigger id="filterPriority" className="mt-1">
                    <SelectValue placeholder="Filter by Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Priorities</SelectItem>
                    <SelectItem value="Low">Low</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                    <SelectItem value="Critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="filterCategory">Category</Label>
                <Select
                  value={filterCategory}
                  onValueChange={(value: TicketCategory | "All") => setFilterCategory(value)}
                >
                  <SelectTrigger id="filterCategory" className="mt-1">
                    <SelectValue placeholder="Filter by Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Categories</SelectItem>
                    <SelectItem value="Hardware">Hardware</SelectItem>
                    <SelectItem value="Software">Software</SelectItem>
                    <SelectItem value="Network">Network</SelectItem>
                    <SelectItem value="Access">Access</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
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
                      <TableCell className="font-medium">{ticket.id}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{ticket.title}</TableCell>
                      <TableCell>{ticket.reportedBy}</TableCell>
                      <TableCell>{ticket.department}</TableCell>
                      <TableCell>{ticket.category}</TableCell>
                      <TableCell>
                        <Badge variant={getPriorityBadgeVariant(ticket.priority)}>{ticket.priority}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(ticket.status)}>{ticket.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={ticket.assignedToId || "Unassigned"}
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
                      <TableCell>{new Date(ticket.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Link href={`/tickets/${ticket.id}`}>
                            <Button variant="outline" size="sm">
                              View
                            </Button>
                          </Link>
                          <Select
                            value={ticket.status}
                            onValueChange={(value: TicketStatus) => handleUpdateTicketStatus(ticket.id, value)}
                            disabled={isUpdatingTicket}
                          >
                            <SelectTrigger className="w-[120px] h-8">
                              <SelectValue placeholder="Update Status" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Open">Open</SelectItem>
                              <SelectItem value="In Progress">In Progress</SelectItem>
                              <SelectItem value="Pending User">Pending User</SelectItem>
                              <SelectItem value="Resolved">Resolved</SelectItem>
                              <SelectItem value="Closed">Closed</SelectItem>
                              <SelectItem value="Reopened">Reopened</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
