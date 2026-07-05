"use client"

import { useEffect, useState } from "react"
import { useRealtime } from "@/lib/realtime"
import { toast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth"

export function RealtimeNotifications() {
  const { user } = useAuth()
  const { tickets, assets, activityLogs } = useRealtime()
  const [lastTicketCount, setLastTicketCount] = useState(0)
  const [lastAssetCount, setLastAssetCount] = useState(0)
  const [lastActivityCount, setLastActivityCount] = useState(0)

  useEffect(() => {
    if (tickets.length > lastTicketCount && lastTicketCount > 0) {
      const newTickets = tickets.slice(0, tickets.length - lastTicketCount)
      newTickets.forEach((ticket) => {
        // Only show notifications for tickets assigned to current user or if user is IT staff
        if (ticket.assigned_to === user?.id || user?.role === "it_admin" || user?.role === "it_technician") {
          toast({
            title: "New Ticket",
            description: `${ticket.title} - Priority: ${ticket.priority}`,
          })
        }
      })
    }
    setLastTicketCount(tickets.length)
  }, [tickets, lastTicketCount, user])

  useEffect(() => {
    if (assets.length > lastAssetCount && lastAssetCount > 0) {
      const newAssets = assets.slice(0, assets.length - lastAssetCount)
      newAssets.forEach((asset) => {
        // Only show notifications for assets assigned to current user or if user is IT staff
        if (asset.assigned_to === user?.id || user?.role === "it_admin" || user?.role === "it_technician") {
          toast({
            title: "Asset Update",
            description: `${asset.name} status changed to ${asset.status}`,
          })
        }
      })
    }
    setLastAssetCount(assets.length)
  }, [assets, lastAssetCount, user])

  useEffect(() => {
    if (activityLogs.length > lastActivityCount && lastActivityCount > 0) {
      const newActivities = activityLogs.slice(0, activityLogs.length - lastActivityCount)
      newActivities.forEach((activity) => {
        // Only show notifications for activities related to current user or if user is IT admin
        if (activity.user_id === user?.id || user?.role === "it_admin") {
          if (activity.action.includes("assigned") || activity.action.includes("approved")) {
            toast({
              title: "System Update",
              description: activity.action,
            })
          }
        }
      })
    }
    setLastActivityCount(activityLogs.length)
  }, [activityLogs, lastActivityCount, user])

  return null
}
