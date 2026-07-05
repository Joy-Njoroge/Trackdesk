import { NextResponse } from "next/server"
import { createAdminClient, requireITAdmin, generateTempPassword } from "@/lib/supabase/admin"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const caller = await requireITAdmin()
  if (!caller) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { name, email, department, role } = await request.json()
  if (!name?.trim() || !email?.trim() || !role) {
    return NextResponse.json({ error: "Name, email, and role are required" }, { status: 400 })
  }

  const tempPassword = generateTempPassword()
  const admin = createAdminClient()

  const { data, error } = await admin.auth.admin.createUser({
    email: email.trim(),
    password: tempPassword,
    email_confirm: true,
    user_metadata: { name: name.trim(), department: department?.trim() || null },
  })

  if (error || !data.user) {
    return NextResponse.json({ error: error?.message || "Failed to create user" }, { status: 400 })
  }

  // The handle_new_auth_user trigger always creates the profile as "employee"
  // (self-signup must never be able to choose otherwise) -- an admin-created
  // account can be any role, so apply it explicitly right after.
  if (role !== "employee") {
    await admin.from("users").update({ role }).eq("id", data.user.id)
  }

  return NextResponse.json({ tempPassword, userId: data.user.id })
}
