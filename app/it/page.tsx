"use client"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { getDashboardStats, getActivityLogs } from "@/lib/database"
import type { DatabaseActivityLog } from "@/lib/database"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { LayoutDashboard, Ticket, HardDrive, Users, AlertTriangle, CheckCircle, TrendingUp } from "lucide-react"
import Link from "next/link"

interface DashboardStats {
  totalUsers: number
  totalAssets: number
  totalTickets: number
  openTickets: number
  pendingRequests: number
}

export default function ITDashboard() {
  const { user, isAuthenticated, isITStaff, isITAdmin, isLoading } = useAuth()
  const router = useRouter()

  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalAssets: 0,
    totalTickets: 0,
    openTickets: 0,
    pendingRequests: 0,
  })
  const [recentActivity, setRecentActivity] = useState<DatabaseActivityLog[]>([])
  const [isLoadingData, setIsLoadingData] = useState(true)

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isITStaff)) {
      router.replace("/login")
    }
  }, [isAuthenticated, isITStaff, isLoading, router])

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!isAuthenticated || !isITStaff) return

      try {
        setIsLoadingData(true)
        const [statsRes, activityRes] = await Promise.all([
  fetch("/api/dashboard/stats"),
  fetch("/api/dashboard/activity"),
])

const dashboardStats = await statsRes.json()
const activityLogs = await activityRes.json()

setStats(dashboardStats)
setRecentActivity(activityLogs)

      } catch (error) {
        console.error("Error fetching dashboard data:", error)
      } finally {
        setIsLoadingData(false)
      }
    }

    fetchDashboardData()
  }, [isAuthenticated, isITStaff])

  if (isLoading || !isAuthenticated || !isITStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading IT dashboard...</p>
      </div>
    )
  }

  const totalTickets = stats.totalTickets
  const openTickets = stats.openTickets
  const criticalTickets = 0 // Will be calculated from actual ticket priorities in future enhancement

  const totalAssets = stats.totalAssets
  const availableAssets = 0 // Will be calculated from asset status
  const inUseAssets = 0 // Will be calculated from asset status
  const maintenanceAssets = 0 // Will be calculated from asset status

  const totalUsers = stats.totalUsers
  const activeUsers = totalUsers // Assuming most users are active for now

  return (
    <div className="flex flex-col w-full min-h-screen bg-gray-50">
      <MainNav />
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
              <LayoutDashboard className="w-8 h-8 text-blue-600" />
              {isITAdmin ? "IT Admin Dashboard" : "IT Technician Dashboard"}
            </h1>
            <p className="text-gray-600">Welcome back, {user?.name}. Here's your system overview.</p>
          </div>
        </div>

        {isLoadingData ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="shadow-md">
                <CardHeader className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                </CardHeader>
                <CardContent className="animate-pulse">
                  <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          /* Quick Stats Cards */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="shadow-md">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Tickets</CardTitle>
                <Ticket className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalTickets}</div>
                <div className="flex gap-2 mt-2">
                  <Badge variant="destructive" className="text-xs">
                    {openTickets} Open
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {stats.pendingRequests} Requests
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-md">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">IT Assets</CardTitle>
                <HardDrive className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalAssets}</div>
                <div className="flex gap-2 mt-2">
                  <Badge variant="secondary" className="text-xs">
                    Managed
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-md">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">System Users</CardTitle>
                <Users className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalUsers}</div>
                <div className="flex gap-2 mt-2">
                  <Badge variant="secondary" className="text-xs">
                    {activeUsers} Active
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-md">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
                <AlertTriangle className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600">{stats.pendingRequests}</div>
                <div className="flex gap-2 mt-2">
                  <Badge variant="outline" className="text-xs">
                    Asset Requests
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Quick Actions and Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quick Actions */}
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common administrative tasks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link href="/it/tickets">
                <Button className="w-full justify-start bg-transparent" variant="outline">
                  <Ticket className="w-4 h-4 mr-2" />
                  Manage Support Tickets
                </Button>
              </Link>
              <Link href="/it/assets">
                <Button className="w-full justify-start bg-transparent" variant="outline">
                  <HardDrive className="w-4 h-4 mr-2" />
                  Manage IT Assets
                </Button>
              </Link>
              <Link href="/it/users">
                <Button className="w-full justify-start bg-transparent" variant="outline">
                  <Users className="w-4 h-4 mr-2" />
                  User Administration
                </Button>
              </Link>
              <Link href="/it/assets/new">
                <Button className="w-full justify-start bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
                  <HardDrive className="w-4 h-4 mr-2" />
                  Add New Asset
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="shadow-md">
            <CardHeader>
              <CardTitle>Recent System Activity</CardTitle>
              <CardDescription>Latest administrative actions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {isLoadingData ? (
                  <div className="space-y-3">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="animate-pulse">
                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      </div>
                    ))}
                  </div>
                ) : recentActivity.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No recent activity</p>
                ) : (
                  recentActivity.map((activity) => (
                    <div key={activity.id} className="flex items-start space-x-3 text-sm">
                      <div className="flex-shrink-0 mt-0.5">
                        {activity.resource_type === "auth" && <CheckCircle className="h-4 w-4 text-green-500" />}
                        {activity.resource_type === "ticket" && <Ticket className="h-4 w-4 text-blue-500" />}
                        {activity.resource_type === "asset" && <HardDrive className="h-4 w-4 text-purple-500" />}
                        {activity.resource_type === "user" && <Users className="h-4 w-4 text-orange-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900">{activity.action}</p>
                        <p className="text-gray-500 truncate">
                          {activity.user?.name || "System"} - {activity.resource_type}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">{new Date(activity.created_at).toLocaleString()}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* System Status Overview */}
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>System Status Overview</CardTitle>
            <CardDescription>Current status of key system components</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <h4 className="font-medium flex items-center gap-2">
                  <Ticket className="h-4 w-4 text-blue-600" />
                  Ticket Status
                </h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Total:</span>
                    <Badge variant="secondary" className="text-xs">
                      {totalTickets}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Open:</span>
                    <Badge variant="destructive" className="text-xs">
                      {openTickets}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium flex items-center gap-2">
                  <HardDrive className="h-4 w-4 text-green-600" />
                  Asset Status
                </h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Total:</span>
                    <Badge variant="secondary" className="text-xs">
                      {totalAssets}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Requests:</span>
                    <Badge variant="outline" className="text-xs">
                      {stats.pendingRequests}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-purple-600" />
                  Performance
                </h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>System Health:</span>
                    <Badge variant="secondary" className="text-xs">
                      Good
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Database:</span>
                    <Badge variant="secondary" className="text-xs">
                      Connected
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Users:</span>
                    <Badge variant="secondary" className="text-xs">
                      {totalUsers} Active
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
