import { NextResponse } from "next/server"
import { createAdminClient, requireITAdmin, generateTempPassword } from "@/lib/supabase/admin"

export const dynamic = "force-dynamic"

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const caller = await requireITAdmin()
  if (!caller) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const tempPassword = generateTempPassword()
  const admin = createAdminClient()

  const { error } = await admin.auth.admin.updateUserById(params.id, { password: tempPassword })
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }

  return NextResponse.json({ tempPassword })
}
