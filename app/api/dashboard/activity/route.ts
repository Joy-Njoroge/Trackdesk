import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    // See app/api/dashboard/stats/route.ts -- must use the server client here,
    // not lib/database.ts's getActivityLogs (browser client, no session in a
    // route handler context, RLS silently returns nothing instead of erroring).
    const supabase = createClient()

    const { data, error } = await supabase
      .from("activity_logs")
      .select(`
        *,
        user:user_id(*)
      `)
      .order("created_at", { ascending: false })
      .limit(5)

    if (error) throw error

    return NextResponse.json(data || [])
  } catch (error) {
    console.error("Error fetching activity logs:", error)
    return NextResponse.json({ error: "Failed to fetch activity" }, { status: 500 })
  }
}
