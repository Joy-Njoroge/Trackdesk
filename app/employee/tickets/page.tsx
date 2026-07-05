"use client"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getTicketsReportedByUser, formatTicketNumber, type DatabaseTicket } from "@/lib/database"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { TicketIcon, PlusCircle, Loader2 } from "lucide-react"
import Link from "next/link"

export default function EmployeeTicketsPage() {
  const { user, isAuthenticated, isEmployee, isLoading } = useAuth()
  const router = useRouter()
  const [tickets, setTickets] = useState<DatabaseTicket[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isEmployee)) {
      router.replace("/login")
    } else if (!isLoading && isAuthenticated && user) {
      loadUserTickets()
    }
  }, [isAuthenticated, isEmployee, isLoading, router, user])

  const loadUserTickets = async () => {
    if (!user) return

    try {
      setLoading(true)
      const userTickets = await getTicketsReportedByUser(user.id)
      setTickets(userTickets)
    } catch (error) {
      console.error("[v0] Error loading user tickets:", error)
    } finally {
      setLoading(false)
    }
  }

  if (isLoading || !isAuthenticated || !isEmployee) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <p>Loading tickets...</p>
        </div>
      </div>
    )
  }

  const filteredTickets = tickets.filter(
    (ticket) =>
      ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.status.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ticket.category && ticket.category.toLowerCase().includes(searchTerm.toLowerCase())) ||
      formatTicketNumber(ticket.ticket_number).toLowerCase().includes(searchTerm.toLowerCase()),
  )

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
              My Tickets
            </h1>
            <p className="text-gray-600">View and manage your submitted IT support tickets</p>
          </div>
          <Link href="/employee/tickets/new">
            <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
              <PlusCircle className="w-4 h-4 mr-2" />
              Submit New Ticket
            </Button>
          </Link>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>My Submitted Tickets</CardTitle>
            <CardDescription>Overview of all support tickets you have submitted.</CardDescription>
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
                      <TableCell colSpan={8} className="text-center py-4 text-muted-foreground">
                        No tickets found matching your criteria or submitted by you.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredTickets.map((ticket) => (
                      <TableRow key={ticket.id}>
                        <TableCell className="font-medium">{formatTicketNumber(ticket.ticket_number)}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{ticket.title}</TableCell>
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
                        <TableCell>{ticket.assigned_user?.name || "Unassigned"}</TableCell>
                        <TableCell>{new Date(ticket.created_at).toLocaleDateString()}</TableCell>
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
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
