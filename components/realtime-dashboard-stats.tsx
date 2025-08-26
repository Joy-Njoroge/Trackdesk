"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useRealtime } from "@/lib/realtime"
import { Ticket, HardDrive, Users, TrendingUp } from "lucide-react"

export function RealtimeDashboardStats() {
  const { tickets, assets, isConnected } = useRealtime()
  const [stats, setStats] = useState({
    totalTickets: 0,
    openTickets: 0,
    inProgressTickets: 0,
    totalAssets: 0,
    availableAssets: 0,
    assignedAssets: 0,
  })

  useEffect(() => {
    const totalTickets = tickets.length
    const openTickets = tickets.filter((t) => t.status === "open").length
    const inProgressTickets = tickets.filter((t) => t.status === "in_progress").length

    const totalAssets = assets.length
    const availableAssets = assets.filter((a) => a.status === "available").length
    const assignedAssets = assets.filter((a) => a.status === "assigned").length

    setStats({
      totalTickets,
      openTickets,
      inProgressTickets,
      totalAssets,
      availableAssets,
      assignedAssets,
    })
  }, [tickets, assets])

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="shadow-md relative">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Live Tickets</CardTitle>
          <div className="flex items-center gap-2">
            <Ticket className="h-4 w-4 text-blue-600" />
            {isConnected && <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>}
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.totalTickets}</div>
          <div className="flex gap-2 mt-2">
            <Badge variant="destructive" className="text-xs">
              {stats.openTickets} Open
            </Badge>
            <Badge variant="default" className="text-xs">
              {stats.inProgressTickets} In Progress
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-md relative">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Live Assets</CardTitle>
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-green-600" />
            {isConnected && <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>}
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.totalAssets}</div>
          <div className="flex gap-2 mt-2">
            <Badge variant="secondary" className="text-xs">
              {stats.availableAssets} Available
            </Badge>
            <Badge variant="default" className="text-xs">
              {stats.assignedAssets} Assigned
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-md">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">System Status</CardTitle>
          <TrendingUp className="h-4 w-4 text-purple-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">Online</div>
          <div className="flex gap-2 mt-2">
            <Badge variant={isConnected ? "secondary" : "destructive"} className="text-xs">
              {isConnected ? "Connected" : "Disconnected"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-md">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Real-time Updates</CardTitle>
          <Users className="h-4 w-4 text-orange-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">Live</div>
          <div className="flex gap-2 mt-2">
            <Badge variant="secondary" className="text-xs">
              Auto-refresh
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
