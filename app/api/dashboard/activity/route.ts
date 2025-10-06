import { NextResponse } from "next/server"
import { getActivityLogs } from "@/lib/database"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const activity = await getActivityLogs(5) // fetch last 5 logs
    return NextResponse.json(activity)
  } catch (error) {
    console.error("Error fetching activity logs:", error)
    return NextResponse.json({ error: "Failed to fetch activity" }, { status: 500 })
  }
}
