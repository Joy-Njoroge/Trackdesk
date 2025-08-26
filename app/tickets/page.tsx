"use client"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { mockTickets, type Ticket } from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { TicketIcon, PlusCircle } from "lucide-react"
import Link from "next/link"

export default function TicketsPage() {
  const { user, isAuthenticated, isEmployee, isITStaff, isLoading } = useAuth()
  const router = useRouter()
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login")
    } else if (!isLoading && isAuthenticated) {
      if (isITStaff) {
        // IT staff sees all tickets
        setTickets(mockTickets)
      } else if (isEmployee && user) {
        // Employees see only their reported tickets
        setTickets(mockTickets.filter((ticket) => ticket.reportedById === user.id))
      } else {
        // Fallback if roles are not clearly defined or user is null
        router.replace("/login")
      }
    }
  }, [isAuthenticated, isEmployee, isITStaff, isLoading, router, user])

  if (isLoading || !isAuthenticated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading tickets...</p>
      </div>
    )
  }

  const filteredTickets = tickets.filter(
    (ticket) =>
      ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.status.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (isITStaff && ticket.reportedBy.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (isITStaff && ticket.department.toLowerCase().includes(searchTerm.toLowerCase())),
  )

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

  const newTicketPath = isITStaff ? "/it/tickets/new" : "/employee/tickets/new"

  return (
    <div className="flex flex-col w-full min-h-screen bg-gray-50">
      <MainNav />
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
              <TicketIcon className="w-8 h-8 text-blue-600" />
              {isITStaff ? "IT Ticket Management" : "My Tickets"}
            </h1>
            <p className="text-gray-600">
              {isITStaff
                ? "Manage and resolve support tickets from employees"
                : "View and manage your submitted IT support tickets"}
            </p>
          </div>
          <Link href={newTicketPath}>
            <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
              <PlusCircle className="w-4 h-4 mr-2" />
              {isITStaff ? "Create New Ticket" : "Submit New Ticket"}
            </Button>
          </Link>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>{isITStaff ? "All Tickets" : "My Submitted Tickets"}</CardTitle>
            <CardDescription>
              Overview of all support tickets {isITStaff ? "in the system" : "you have submitted"}.
            </CardDescription>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Label htmlFor="search">Search Tickets</Label>
                <Input
                  id="search"
                  placeholder="Search by title, description, or status..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Title</TableHead>
                  {isITStaff && <TableHead>Reporter</TableHead>}
                  {isITStaff && <TableHead>Department</TableHead>}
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
                    <TableCell colSpan={isITStaff ? 10 : 8} className="text-center py-4 text-muted-foreground">
                      No tickets found matching your criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTickets.map((ticket) => (
                    <TableRow key={ticket.id}>
                      <TableCell className="font-medium">{ticket.id}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{ticket.title}</TableCell>
                      {isITStaff && <TableCell>{ticket.reportedBy}</TableCell>}
                      {isITStaff && <TableCell>{ticket.department}</TableCell>}
                      <TableCell>{ticket.category}</TableCell>
                      <TableCell>
                        <Badge variant={getPriorityBadgeVariant(ticket.priority)}>{ticket.priority}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(ticket.status)}>{ticket.status}</Badge>
                      </TableCell>
                      <TableCell>{ticket.assignedTo || "Unassigned"}</TableCell>
                      <TableCell>{new Date(ticket.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <Link href={`/tickets/${ticket.id}`}>
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                        </Link>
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
