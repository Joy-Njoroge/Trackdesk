import { createClient as createServiceClient } from "@supabase/supabase-js"
import { createClient as createServerClient } from "@/lib/supabase/server"

// Service-role client for privileged operations (auth.admin.*) that bypass RLS
// entirely. Only ever import this from server-only code (route handlers).
export function createAdminClient() {
  return createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

// Verifies the request's own session belongs to an it_admin before any
// privileged route handler proceeds -- defense in depth on top of RLS, since
// the service-role client used afterwards doesn't go through RLS at all.
export async function requireITAdmin() {
  const supabase = createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase.from("users").select("role").eq("id", user.id).single()
  if (profile?.role !== "it_admin") return null

  return user
}

export function generateTempPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"
  let password = "Tk-"
  for (let i = 0; i < 10; i++) {
    password += chars[Math.floor(Math.random() * chars.length)]
  }
  return password
}
