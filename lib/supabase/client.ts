import { createClient as createSupabaseClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Create and export the client instance
export const supabase = createSupabaseClient(supabaseUrl, supabaseAnonKey)

// Export the createClient function for consistency with imports
export function createClient() {
  return createSupabaseClient(supabaseUrl, supabaseAnonKey)
}
