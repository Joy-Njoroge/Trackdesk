"use client"

import React, { createContext, useContext, useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useAuth } from "@/lib/auth"
import type { RealtimeChannel } from "@supabase/supabase-js"
import type { DatabaseTicket, DatabaseAsset, DatabaseActivityLog } from "@/lib/database"

interface RealtimeContextType {
  tickets: DatabaseTicket[]
  assets: DatabaseAsset[]
  activityLogs: DatabaseActivityLog[]
  isConnected: boolean
  subscribeToTickets: () => void
  subscribeToAssets: () => void
  subscribeToActivity: () => void
  unsubscribeAll: () => void
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined)

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useAuth()
  const [tickets, setTickets] = useState<DatabaseTicket[]>([])
  const [assets, setAssets] = useState<DatabaseAsset[]>([])
  const [activityLogs, setActivityLogs] = useState<DatabaseActivityLog[]>([])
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
        async (payload) => {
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
      .subscribe((status) => {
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
        async (payload) => {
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
        async (payload) => {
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
      isConnected,
      subscribeToTickets,
      subscribeToAssets,
      subscribeToActivity,
      unsubscribeAll,
    }),
    [tickets, assets, activityLogs, isConnected],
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
  const { tickets, subscribeToTickets, isConnected } = useRealtime()

  useEffect(() => {
    subscribeToTickets()
  }, [])

  return { tickets, isConnected }
}

export function useRealtimeAssets() {
  const { assets, subscribeToAssets, isConnected } = useRealtime()

  useEffect(() => {
    subscribeToAssets()
  }, [])

  return { assets, isConnected }
}

export function useRealtimeActivity() {
  const { activityLogs, subscribeToActivity, isConnected } = useRealtime()

  useEffect(() => {
    subscribeToActivity()
  }, [])

  return { activityLogs, isConnected }
}
