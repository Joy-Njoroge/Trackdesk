import { createClient } from "@/lib/supabase/client"
import { createClient as createServerClient } from "@/lib/supabase/server"

export interface DatabaseUser {
  id: string
  email: string
  name: string
  role: "employee" | "it_technician" | "it_admin"
  status: "active" | "inactive" | "suspended"
  department: string | null
  employee_id: string | null
  avatar: string | null
  created_at: string
  last_login: string | null
  updated_at: string
}

export interface DatabaseAsset {
  id: string
  name: string
  type: string
  model: string | null
  serial_number: string | null
  status: "available" | "assigned" | "maintenance" | "retired"
  condition: "excellent" | "good" | "fair" | "poor"
  assigned_to: string | null
  location: string | null
  purchase_date: string | null
  warranty_expiry: string | null
  notes: string | null
  created_at: string
  updated_at: string
  assigned_user?: DatabaseUser
}

export interface DatabaseTicket {
  id: string
  title: string
  description: string
  status: "open" | "in_progress" | "resolved" | "closed"
  priority: "low" | "medium" | "high" | "urgent"
  category: string | null
  requester_id: string
  assigned_to: string | null
  asset_id: string | null
  created_at: string
  updated_at: string
  resolved_at: string | null
  requester?: DatabaseUser
  assigned_user?: DatabaseUser
  asset?: DatabaseAsset
}

export interface DatabaseAssetRequest {
  id: string
  requester_id: string
  asset_type: string
  justification: string
  status: string
  approved_by: string | null
  created_at: string
  updated_at: string
  requester?: DatabaseUser
  approver?: DatabaseUser
}

export interface DatabaseActivityLog {
  id: string
  user_id: string | null
  action: string
  resource_type: string
  resource_id: string | null
  details: any
  created_at: string
  user?: DatabaseUser
}

// User operations
export const getUsers = async (isServer = false): Promise<DatabaseUser[]> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase.from("users").select("*").order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching users:", error)
    return []
  }

  return data || []
}

export const getUserById = async (id: string, isServer = false): Promise<DatabaseUser | null> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase.from("users").select("*").eq("id", id).single()

  if (error) {
    console.error("Error fetching user:", error)
    return null
  }

  return data
}

export const updateUser = async (id: string, updates: Partial<DatabaseUser>, isServer = false): Promise<boolean> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { error } = await supabase
    .from("users")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)

  if (error) {
    console.error("Error updating user:", error)
    return false
  }

  return true
}

// Asset operations
export const getAssets = async (isServer = false): Promise<DatabaseAsset[]> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase
    .from("assets")
    .select(`
      *,
      assigned_user:assigned_to(*)
    `)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching assets:", error)
    return []
  }

  return data || []
}

export const getAssetById = async (id: string, isServer = false): Promise<DatabaseAsset | null> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase
    .from("assets")
    .select(`
      *,
      assigned_user:assigned_to(*)
    `)
    .eq("id", id)
    .single()

  if (error) {
    console.error("Error fetching asset:", error)
    return null
  }

  return data
}

export const createAsset = async (
  asset: Omit<DatabaseAsset, "id" | "created_at" | "updated_at">,
  isServer = false,
): Promise<DatabaseAsset | null> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase.from("assets").insert(asset).select().single()

  if (error) {
    console.error("Error creating asset:", error)
    return null
  }

  return data
}

export const updateAsset = async (id: string, updates: Partial<DatabaseAsset>, isServer = false): Promise<boolean> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { error } = await supabase
    .from("assets")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)

  if (error) {
    console.error("Error updating asset:", error)
    return false
  }

  return true
}

export const getAssetsAssignedToUser = async (userId: string, isServer = false): Promise<DatabaseAsset[]> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase
    .from("assets")
    .select(`
      *,
      assigned_user:assigned_to(*)
    `)
    .eq("assigned_to", userId)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching user assets:", error)
    return []
  }

  return data || []
}

// Ticket operations
export const getTickets = async (isServer = false): Promise<DatabaseTicket[]> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase
    .from("tickets")
    .select(`
      *,
      requester:requester_id(*),
      assigned_user:assigned_to(*),
      asset:asset_id(*)
    `)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching tickets:", error)
    return []
  }

  return data || []
}

export const getTicketById = async (id: string, isServer = false): Promise<DatabaseTicket | null> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase
    .from("tickets")
    .select(`
      *,
      requester:requester_id(*),
      assigned_user:assigned_to(*),
      asset:asset_id(*)
    `)
    .eq("id", id)
    .single()

  if (error) {
    console.error("Error fetching ticket:", error)
    return null
  }

  return data
}

export const createTicket = async (
  ticket: Omit<DatabaseTicket, "id" | "created_at" | "updated_at" | "resolved_at">,
  isServer = false,
): Promise<DatabaseTicket | null> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase
    .from("tickets")
    .insert(ticket)
    .select(`
      *,
      requester:requester_id(*),
      assigned_user:assigned_to(*),
      asset:asset_id(*)
    `)
    .single()

  if (error) {
    console.error("Error creating ticket:", error)
    return null
  }

  return data
}

export const updateTicket = async (
  id: string,
  updates: Partial<DatabaseTicket>,
  isServer = false,
): Promise<boolean> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { error } = await supabase
    .from("tickets")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)

  if (error) {
    console.error("Error updating ticket:", error)
    return false
  }

  return true
}

export const getTicketsReportedByUser = async (userId: string, isServer = false): Promise<DatabaseTicket[]> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase
    .from("tickets")
    .select(`
      *,
      requester:requester_id(*),
      assigned_user:assigned_to(*),
      asset:asset_id(*)
    `)
    .eq("requester_id", userId)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching user tickets:", error)
    return []
  }

  return data || []
}

export const getTicketsAssignedToUser = async (userId: string, isServer = false): Promise<DatabaseTicket[]> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase
    .from("tickets")
    .select(`
      *,
      requester:requester_id(*),
      assigned_user:assigned_to(*),
      asset:asset_id(*)
    `)
    .eq("assigned_to", userId)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching assigned tickets:", error)
    return []
  }

  return data || []
}

// Asset request operations
export const getAssetRequests = async (isServer = false): Promise<DatabaseAssetRequest[]> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase
    .from("asset_requests")
    .select(`
      *,
      requester:requester_id(*),
      approver:approved_by(*)
    `)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching asset requests:", error)
    return []
  }

  return data || []
}

export const getAssetRequestById = async (id: string, isServer = false): Promise<DatabaseAssetRequest | null> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase
    .from("asset_requests")
    .select(`
      *,
      requester:requester_id(*),
      approver:approved_by(*)
    `)
    .eq("id", id)
    .single()

  if (error) {
    console.error("Error fetching asset request:", error)
    return null
  }

  return data
}

export const createAssetRequest = async (
  request: Omit<DatabaseAssetRequest, "id" | "created_at" | "updated_at">,
  isServer = false,
): Promise<DatabaseAssetRequest | null> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase
    .from("asset_requests")
    .insert(request)
    .select(`
      *,
      requester:requester_id(*),
      approver:approved_by(*)
    `)
    .single()

  if (error) {
    console.error("Error creating asset request:", error)
    return null
  }

  return data
}

export const updateAssetRequest = async (
  id: string,
  updates: Partial<DatabaseAssetRequest>,
  isServer = false,
): Promise<boolean> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { error } = await supabase
    .from("asset_requests")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)

  if (error) {
    console.error("Error updating asset request:", error)
    return false
  }

  return true
}

export const getAssetRequestsByUserId = async (userId: string, isServer = false): Promise<DatabaseAssetRequest[]> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase
    .from("asset_requests")
    .select(`
      *,
      requester:requester_id(*),
      approver:approved_by(*)
    `)
    .eq("requester_id", userId)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching user asset requests:", error)
    return []
  }

  return data || []
}

// Activity log operations
export const getActivityLogs = async (limit = 50, isServer = false): Promise<DatabaseActivityLog[]> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { data, error } = await supabase
    .from("activity_logs")
    .select(`
      *,
      user:user_id(*)
    `)
    .order("created_at", { ascending: false })
    .limit(limit)

  if (error) {
    console.error("Error fetching activity logs:", error)
    return []
  }

  return data || []
}

export const logActivity = async (
  activity: {
    user_id?: string
    action: string
    resource_type: string
    resource_id?: string
    details?: any
  },
  isServer = false,
): Promise<boolean> => {
  const supabase = isServer ? createServerClient() : createClient()

  const { error } = await supabase.from("activity_logs").insert(activity)

  if (error) {
    console.error("Error logging activity:", error)
    return false
  }

  return true
}

// Dashboard statistics
export const getDashboardStats = async (isServer = false) => {
  const supabase = isServer ? createServerClient() : createClient()

  try {
    const [
      { count: totalUsers },
      { count: totalAssets },
      { count: totalTickets },
      { count: openTickets },
      { count: pendingRequests },
    ] = await Promise.all([
      supabase.from("users").select("*", { count: "exact", head: true }),
      supabase.from("assets").select("*", { count: "exact", head: true }),
      supabase.from("tickets").select("*", { count: "exact", head: true }),
      supabase.from("tickets").select("*", { count: "exact", head: true }).eq("status", "open"),
      supabase.from("asset_requests").select("*", { count: "exact", head: true }).eq("status", "pending"),
    ])

    return {
      totalUsers: totalUsers || 0,
      totalAssets: totalAssets || 0,
      totalTickets: totalTickets || 0,
      openTickets: openTickets || 0,
      pendingRequests: pendingRequests || 0,
    }
  } catch (error) {
    console.error("Error fetching dashboard stats:", error)
    return {
      totalUsers: 0,
      totalAssets: 0,
      totalTickets: 0,
      openTickets: 0,
      pendingRequests: 0,
    }
  }
}
