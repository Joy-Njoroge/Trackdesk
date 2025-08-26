"use client"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { getTicketsReportedByUser, getAssetRequestsByUserId, type Ticket, type AssetRequest } from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Loader2, TicketIcon, FileText, HardDrive, Bell } from "lucide-react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"

export default function EmployeeDashboardPage() {
  const { user, isAuthenticated, isEmployee, isLoading } = useAuth()
  const router = useRouter()
  const [myTickets, setMyTickets] = useState<Ticket[]>([])
  const [myRequests, setMyRequests] = useState<AssetRequest[]>([])

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isEmployee)) {
      router.replace("/login")
    } else if (!isLoading && isAuthenticated && user) {
      setMyTickets(getTicketsReportedByUser(user.id))
      setMyRequests(getAssetRequestsByUserId(user.id))
    }
  }, [isAuthenticated, isEmployee, isLoading, router, user])

  if (isLoading || !isAuthenticated || !isEmployee) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
        <p className="ml-4 text-lg text-gray-700">Loading employee dashboard...</p>
      </div>
    )
  }

  const openTickets = myTickets.filter((ticket) => ticket.status !== "Resolved" && ticket.status !== "Closed").length
  const pendingRequests = myRequests.filter((request) => request.status === "Pending").length

  const latestTickets = myTickets
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)
  const latestRequests = myRequests
    .sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime())
    .slice(0, 5)

  const getStatusBadgeVariant = (status: Ticket["status"] | AssetRequest["status"]) => {
    switch (status) {
      case "Open":
      case "Pending":
        return "destructive"
      case "In Progress":
      case "Approved":
        return "default"
      case "Resolved":
      case "Fulfilled":
        return "success"
      case "Closed":
      case "Rejected":
      case "Cancelled":
        return "outline"
      case "Pending User":
        return "secondary"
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
            <h1 className="text-3xl font-bold text-gray-800">Welcome, {user?.name}!</h1>
            <p className="text-gray-600">Your personal IT support dashboard.</p>
          </div>
          <Link href="/notifications">
            <Button variant="outline" className="flex items-center gap-2 bg-transparent">
              <Bell className="h-5 w-5" />
              Notifications
            </Button>
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card className="shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Open Tickets</CardTitle>
              <TicketIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{openTickets}</div>
              <p className="text-xs text-muted-foreground">Tickets awaiting resolution</p>
            </CardContent>
          </Card>
          <Card className="shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingRequests}</div>
              <p className="text-xs text-muted-foreground">Asset requests awaiting approval</p>
            </CardContent>
          </Card>
          <Card className="shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Assigned Assets</CardTitle>
              <HardDrive className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{user?.employeeId ? myTickets.length : 0}</div>{" "}
              {/* Placeholder, should fetch actual assigned assets */}
              <p className="text-xs text-muted-foreground">IT assets currently assigned to you</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle>My Latest Tickets</CardTitle>
              <CardDescription>Recent support tickets you have submitted.</CardDescription>
            </CardHeader>
            <CardContent>
              {latestTickets.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No tickets submitted yet.</p>
              ) : (
                <ul className="space-y-3">
                  {latestTickets.map((ticket) => (
                    <li key={ticket.id} className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <Link href={`/employee/tickets/${ticket.id}`} className="font-medium hover:underline">
                          {ticket.title}
                        </Link>
                        <span className="text-sm text-muted-foreground">
                          {new Date(ticket.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <Badge variant={getStatusBadgeVariant(ticket.status)}>{ticket.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-4 text-right">
                <Link href="/employee/tickets">
                  <Button variant="outline" size="sm">
                    View All Tickets
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-md">
            <CardHeader>
              <CardTitle>My Latest Asset Requests</CardTitle>
              <CardDescription>Recent IT asset requests you have submitted.</CardDescription>
            </CardHeader>
            <CardContent>
              {latestRequests.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No asset requests submitted yet.</p>
              ) : (
                <ul className="space-y-3">
                  {latestRequests.map((request) => (
                    <li key={request.id} className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="font-medium">{request.assetType}</span>
                        <span className="text-sm text-muted-foreground">
                          {new Date(request.requestDate).toLocaleDateString()}
                        </span>
                      </div>
                      <Badge variant={getStatusBadgeVariant(request.status)}>{request.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-4 text-right">
                <Link href="/employee/requests">
                  <Button variant="outline" size="sm">
                    View All Requests
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
