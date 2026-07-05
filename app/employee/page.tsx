"use client"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  getTicketsReportedByUser,
  getAssetRequestsByUserId,
  getAssetsAssignedToUser,
  type DatabaseTicket,
  type DatabaseAssetRequest,
  type DatabaseAsset,
} from "@/lib/database"
import { useAuth } from "@/lib/auth"
import { useRealtimeAssets } from "@/lib/realtime"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Loader2, TicketIcon, FileText, HardDrive, Bell } from "lucide-react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"

export default function EmployeeDashboardPage() {
  const { user, isAuthenticated, isEmployee, isLoading } = useAuth()
  const router = useRouter()
  const { assets: liveAssetEvents } = useRealtimeAssets()
  const [myTickets, setMyTickets] = useState<DatabaseTicket[]>([])
  const [myRequests, setMyRequests] = useState<DatabaseAssetRequest[]>([])
  const [myAssets, setMyAssets] = useState<DatabaseAsset[]>([])
  const [isLoadingData, setIsLoadingData] = useState(true)

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isEmployee)) {
      router.replace("/login")
    } else if (!isLoading && isAuthenticated && user) {
      loadDashboardData()
    }
    // liveAssetEvents.length changing means some asset changed somewhere in the
    // system (assignment isn't filtered server-side) -- re-fetch our own
    // assigned-assets count rather than trying to merge/filter the event locally.
  }, [isAuthenticated, isEmployee, isLoading, router, user, liveAssetEvents.length])

  const loadDashboardData = async () => {
    if (!user) return
    try {
      setIsLoadingData(true)
      const [tickets, requests, assets] = await Promise.all([
        getTicketsReportedByUser(user.id),
        getAssetRequestsByUserId(user.id),
        getAssetsAssignedToUser(user.id),
      ])
      setMyTickets(tickets)
      setMyRequests(requests)
      setMyAssets(assets)
    } catch (error) {
      console.error("[v0] Error loading employee dashboard data:", error)
    } finally {
      setIsLoadingData(false)
    }
  }

  if (isLoading || !isAuthenticated || !isEmployee) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
        <p className="ml-4 text-lg text-gray-700">Loading employee dashboard...</p>
      </div>
    )
  }

  const openTickets = myTickets.filter((ticket) => ticket.status !== "resolved" && ticket.status !== "closed").length
  const pendingRequests = myRequests.filter((request) => request.status === "pending").length

  const latestTickets = [...myTickets]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5)
  const latestRequests = [...myRequests]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5)

  const getStatusBadgeVariant = (status: DatabaseTicket["status"] | DatabaseAssetRequest["status"]) => {
    switch (status) {
      case "open":
      case "pending":
        return "destructive"
      case "in_progress":
      case "approved":
        return "default"
      case "resolved":
      case "fulfilled":
        return "success"
      case "closed":
      case "rejected":
      case "cancelled":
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
            <h1 className="text-3xl font-bold text-gray-800">Welcome, {user?.name}!</h1>
            <p className="text-gray-600">Your personal IT support dashboard.</p>
          </div>
          <Link href="/notifications">
            <Button variant="outline" className="flex items-center gap-2 text-gray-700 dark:text-gray-200">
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
              <div className="text-2xl font-bold">{myAssets.length}</div>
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
                        <Link href={`/tickets/${ticket.id}`} className="font-medium hover:underline">
                          {ticket.title}
                        </Link>
                        <span className="text-sm text-muted-foreground">
                          {new Date(ticket.created_at).toLocaleDateString()}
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
                        <span className="font-medium">{request.asset_type}</span>
                        <span className="text-sm text-muted-foreground">
                          {new Date(request.created_at).toLocaleDateString()}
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
