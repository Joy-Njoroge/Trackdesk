"use client"

import React, { createContext, useContext, useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useAuth } from "@/lib/auth"
import type { RealtimeChannel, RealtimePostgresChangesPayload, RealtimePostgresInsertPayload } from "@supabase/supabase-js"
import type { DatabaseTicket, DatabaseAsset, DatabaseActivityLog, DatabaseNotification } from "@/lib/database"

interface RealtimeContextType {
  tickets: DatabaseTicket[]
  assets: DatabaseAsset[]
  activityLogs: DatabaseActivityLog[]
  notifications: DatabaseNotification[]
  isConnected: boolean
  isAuthenticated: boolean
  subscribeToTickets: () => void
  subscribeToAssets: () => void
  subscribeToActivity: () => void
  subscribeToNotifications: () => void
  unsubscribeAll: () => void
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined)

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useAuth()
  const [tickets, setTickets] = useState<DatabaseTicket[]>([])
  const [assets, setAssets] = useState<DatabaseAsset[]>([])
  const [activityLogs, setActivityLogs] = useState<DatabaseActivityLog[]>([])
  const [notifications, setNotifications] = useState<DatabaseNotification[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [channels, setChannels] = useState<RealtimeChannel[]>([])

  const supabase = createClient()

  const subscribeToTickets = () => {
    if (!isAuthenticated || !user) return

    const channel = supabase
      .channel("tickets-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tickets",
        },
        async (payload: RealtimePostgresChangesPayload<DatabaseTicket>) => {
          console.log("Ticket change received:", payload)

          if (payload.eventType === "INSERT") {
            // Fetch the complete ticket with relations
            const { data } = await supabase
              .from("tickets")
              .select(`
                *,
                requester:requester_id(*),
                assigned_user:assigned_to(*),
                asset:asset_id(*)
              `)
              .eq("id", payload.new.id)
              .single()

            if (data) {
              setTickets((prev) => [data, ...prev])
            }
          } else if (payload.eventType === "UPDATE") {
            // Fetch the updated ticket with relations
            const { data } = await supabase
              .from("tickets")
              .select(`
                *,
                requester:requester_id(*),
                assigned_user:assigned_to(*),
                asset:asset_id(*)
              `)
              .eq("id", payload.new.id)
              .single()

            if (data) {
              setTickets((prev) => prev.map((ticket) => (ticket.id === data.id ? data : ticket)))
            }
          } else if (payload.eventType === "DELETE") {
            setTickets((prev) => prev.filter((ticket) => ticket.id !== payload.old.id))
          }
        },
      )
      .subscribe((status: string) => {
        if (status === "SUBSCRIBED") {
          setIsConnected(true)
        }
      })

    setChannels((prev) => [...prev, channel])
  }

  const subscribeToAssets = () => {
    if (!isAuthenticated || !user) return

    const channel = supabase
      .channel("assets-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "assets",
        },
        async (payload: RealtimePostgresChangesPayload<DatabaseAsset>) => {
          console.log("Asset change received:", payload)

          if (payload.eventType === "INSERT") {
            const { data } = await supabase
              .from("assets")
              .select(`
                *,
                assigned_user:assigned_to(*)
              `)
              .eq("id", payload.new.id)
              .single()

            if (data) {
              setAssets((prev) => [data, ...prev])
            }
          } else if (payload.eventType === "UPDATE") {
            const { data } = await supabase
              .from("assets")
              .select(`
                *,
                assigned_user:assigned_to(*)
              `)
              .eq("id", payload.new.id)
              .single()

            if (data) {
              setAssets((prev) => prev.map((asset) => (asset.id === data.id ? data : asset)))
            }
          } else if (payload.eventType === "DELETE") {
            setAssets((prev) => prev.filter((asset) => asset.id !== payload.old.id))
          }
        },
      )
      .subscribe()

    setChannels((prev) => [...prev, channel])
  }

  const subscribeToActivity = () => {
    if (!isAuthenticated || !user) return

    const channel = supabase
      .channel("activity-changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "activity_logs",
        },
        async (payload: RealtimePostgresInsertPayload<DatabaseActivityLog>) => {
          console.log("Activity change received:", payload)

          // Fetch the complete activity log with user relation
          const { data } = await supabase
            .from("activity_logs")
            .select(`
              *,
              user:user_id(*)
            `)
            .eq("id", payload.new.id)
            .single()

          if (data) {
            setActivityLogs((prev) => [data, ...prev.slice(0, 49)]) // Keep only last 50
          }
        },
      )
      .subscribe()

    setChannels((prev) => [...prev, channel])
  }

  const subscribeToNotifications = () => {
    if (!isAuthenticated || !user) return

    // Filtered server-side to this user's own rows -- unlike the other
    // channels above, notifications are personal, so there's no reason to
    // stream everyone else's over the wire at all.
    const channel = supabase
      .channel("notifications-changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload: RealtimePostgresInsertPayload<DatabaseNotification>) => {
          setNotifications((prev) => [payload.new, ...prev])
        },
      )
      .subscribe()

    setChannels((prev) => [...prev, channel])
  }

  const unsubscribeAll = () => {
    channels.forEach((channel) => {
      supabase.removeChannel(channel)
    })
    setChannels([])
    setIsConnected(false)
  }

  useEffect(() => {
    return () => {
      unsubscribeAll()
    }
  }, [])

  const value = React.useMemo(
    () => ({
      tickets,
      assets,
      activityLogs,
      notifications,
      isConnected,
      isAuthenticated,
      subscribeToTickets,
      subscribeToAssets,
      subscribeToActivity,
      subscribeToNotifications,
      unsubscribeAll,
    }),
    [tickets, assets, activityLogs, notifications, isConnected, isAuthenticated],
  )

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
}

export function useRealtime() {
  const context = useContext(RealtimeContext)
  if (context === undefined) {
    throw new Error("useRealtime must be used within a RealtimeProvider")
  }
  return context
}

export function useRealtimeTickets() {
  const { tickets, subscribeToTickets, isConnected, isAuthenticated } = useRealtime()

  // subscribeToTickets() no-ops until auth has resolved -- depending on
  // isAuthenticated (rather than running once on mount) means it actually
  // fires again once that becomes true, instead of silently never subscribing
  // when this hook happens to run before the initial auth check completes.
  useEffect(() => {
    subscribeToTickets()
  }, [isAuthenticated])

  return { tickets, isConnected }
}

export function useRealtimeAssets() {
  const { assets, subscribeToAssets, isConnected, isAuthenticated } = useRealtime()

  useEffect(() => {
    subscribeToAssets()
  }, [isAuthenticated])

  return { assets, isConnected }
}

export function useRealtimeActivity() {
  const { activityLogs, subscribeToActivity, isConnected, isAuthenticated } = useRealtime()

  useEffect(() => {
    subscribeToActivity()
  }, [isAuthenticated])

  return { activityLogs, isConnected }
}

export function useRealtimeNotifications() {
  const { notifications, subscribeToNotifications, isConnected, isAuthenticated } = useRealtime()

  useEffect(() => {
    subscribeToNotifications()
  }, [isAuthenticated])

  return { notifications, isConnected }
}
