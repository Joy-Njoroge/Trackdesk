import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    // Must use the server client (reads the request's auth cookies) rather than
    // lib/database.ts's getDashboardStats, which uses the browser client -- that
    // has no session when run inside a route handler, so RLS silently returns 0
    // for everything instead of an error.
    const supabase = createClient()

    const results = await Promise.all([
      supabase.from("users").select("*", { count: "exact", head: true }),
      supabase.from("assets").select("*", { count: "exact", head: true }),
      supabase.from("tickets").select("*", { count: "exact", head: true }),
      supabase.from("tickets").select("*", { count: "exact", head: true }).eq("status", "open"),
      supabase.from("asset_requests").select("*", { count: "exact", head: true }).eq("status", "pending"),
    ])

    const firstError = results.find((result) => result.error)?.error
    if (firstError) {
      console.error("Error fetching dashboard stats:", firstError)
      return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 })
    }

    const [{ count: totalUsers }, { count: totalAssets }, { count: totalTickets }, { count: openTickets }, { count: pendingRequests }] =
      results

    return NextResponse.json({
      totalUsers: totalUsers || 0,
      totalAssets: totalAssets || 0,
      totalTickets: totalTickets || 0,
      openTickets: openTickets || 0,
      pendingRequests: pendingRequests || 0,
    })
  } catch (error) {
    console.error("Error fetching dashboard stats:", error)
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 })
  }
}
