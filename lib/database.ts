import { createClient } from "@/lib/supabase/client"

export interface DatabaseBranch {
  id: string
  name: string
  code: string
  address: string | null
  created_at: string
}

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
  assigned_date: string | null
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
  ticket_number: number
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

export interface DatabaseTicketComment {
  id: string
  ticket_id: string
  user_id: string
  comment_text: string
  is_internal: boolean
  created_at: string
  user?: DatabaseUser
}

export const formatTicketNumber = (ticketNumber: number): string => `TK${String(ticketNumber).padStart(3, "0")}`

export interface DatabaseAssetRequest {
  id: string
  request_number: number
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

export const formatRequestNumber = (requestNumber: number): string => `RQ${String(requestNumber).padStart(3, "0")}`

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

export interface DatabaseNotification {
  id: string
  user_id: string
  message: string
  type: "info" | "success" | "warning" | "error"
  category: string | null
  action_url: string | null
  read: boolean
  created_at: string
}

// User operations
export const getUsers = async (): Promise<DatabaseUser[]> => {
  const supabase = createClient()

  const { data, error } = await supabase.from("users").select("*").order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching users:", error)
    return []
  }

  return data || []
}

export const getUserById = async (id: string): Promise<DatabaseUser | null> => {
  const supabase = createClient()

  const { data, error } = await supabase.from("users").select("*").eq("id", id).single()

  if (error) {
    console.error("Error fetching user:", error)
    return null
  }

  return data
}

export const updateUser = async (id: string, updates: Partial<DatabaseUser>): Promise<boolean> => {
  const supabase = createClient()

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

// Looks up a user by name (case-insensitive), creating a placeholder record if
// none exists yet -- used when reassigning an asset to someone typed in by name
// rather than picked from a list, e.g. a new hire who isn't in the system yet.
export const findOrCreateUserByName = async (rawName: string): Promise<string | null> => {
  const name = rawName.trim()
  if (!name) return null

  const supabase = createClient()

  // Escape ILIKE wildcard metacharacters in user-typed input so a stray "%" or
  // "_" can't turn this into a wildcard match against an unrelated user.
  const escapedName = name.replace(/[\\%_]/g, (char) => `\\${char}`)

  const { data: existing, error: findError } = await supabase
    .from("users")
    .select("id")
    .ilike("name", escapedName)
    .limit(1)
    .maybeSingle()

  if (findError) {
    console.error("Error looking up user by name:", findError)
    return null
  }
  if (existing) return existing.id

  const email = `${name
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .trim()
    .replace(/\s+/g, ".")}@placeholder.trackdesk.local`

  const { data: created, error: createError } = await supabase
    .from("users")
    .insert({
      name,
      email,
      role: "employee",
      status: "active",
      employee_id: name.replace(/\s+/g, "_").toLowerCase(),
    })
    .select("id")
    .single()

  if (createError) {
    console.error("Error creating user by name:", createError)
    return null
  }

  return created.id
}

// Asset operations
export const getAssets = async (): Promise<DatabaseAsset[]> => {
  const supabase = createClient()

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

export const getAssetById = async (id: string): Promise<DatabaseAsset | null> => {
  const supabase = createClient()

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
): Promise<DatabaseAsset | null> => {
  const supabase = createClient()

  const { data, error } = await supabase.from("assets").insert(asset).select().single()

  if (error) {
    console.error("Error creating asset:", error)
    return null
  }

  return data
}

export const updateAsset = async (id: string, updates: Partial<DatabaseAsset>): Promise<boolean> => {
  const supabase = createClient()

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

export const getAssetsAssignedToUser = async (userId: string): Promise<DatabaseAsset[]> => {
  const supabase = createClient()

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
export const getTickets = async (): Promise<DatabaseTicket[]> => {
  const supabase = createClient()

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

export const getTicketById = async (id: string): Promise<DatabaseTicket | null> => {
  const supabase = createClient()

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
  ticket: Omit<DatabaseTicket, "id" | "ticket_number" | "created_at" | "updated_at" | "resolved_at">,
): Promise<DatabaseTicket | null> => {
  const supabase = createClient()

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

export const updateTicket = async (id: string, updates: Partial<DatabaseTicket>): Promise<boolean> => {
  const supabase = createClient()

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

export const getTicketsReportedByUser = async (userId: string): Promise<DatabaseTicket[]> => {
  const supabase = createClient()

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

export const getTicketsAssignedToUser = async (userId: string): Promise<DatabaseTicket[]> => {
  const supabase = createClient()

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

// Ticket comment operations
export const getTicketComments = async (ticketId: string): Promise<DatabaseTicketComment[]> => {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("ticket_comments")
    .select(`
      *,
      user:user_id(*)
    `)
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true })

  if (error) {
    console.error("Error fetching ticket comments:", error)
    return []
  }

  return data || []
}

export const createTicketComment = async (comment: {
  ticket_id: string
  user_id: string
  comment_text: string
  is_internal: boolean
}): Promise<DatabaseTicketComment | null> => {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("ticket_comments")
    .insert(comment)
    .select(`
      *,
      user:user_id(*)
    `)
    .single()

  if (error) {
    console.error("Error creating ticket comment:", error)
    return null
  }

  return data
}

// Asset request operations
export const getAssetRequests = async (): Promise<DatabaseAssetRequest[]> => {
  const supabase = createClient()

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

export const getAssetRequestById = async (id: string): Promise<DatabaseAssetRequest | null> => {
  const supabase = createClient()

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
  request: Omit<DatabaseAssetRequest, "id" | "request_number" | "created_at" | "updated_at">,
): Promise<DatabaseAssetRequest | null> => {
  const supabase = createClient()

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

export const updateAssetRequest = async (id: string, updates: Partial<DatabaseAssetRequest>): Promise<boolean> => {
  const supabase = createClient()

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

export const getAssetRequestsByUserId = async (userId: string): Promise<DatabaseAssetRequest[]> => {
  const supabase = createClient()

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
export const getActivityLogs = async (limit = 50): Promise<DatabaseActivityLog[]> => {
  const supabase = createClient()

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

export const logActivity = async (activity: {
  user_id?: string
  action: string
  resource_type: string
  resource_id?: string
  details?: any
}): Promise<boolean> => {
  const supabase = createClient()

  const { error } = await supabase.from("activity_logs").insert(activity)

  if (error) {
    console.error("Error logging activity:", error)
    return false
  }

  return true
}

// Dashboard statistics
export const getDashboardStats = async () => {
  const supabase = createClient()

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

// Notification operations
export const getNotifications = async (userId: string): Promise<DatabaseNotification[]> => {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching notifications:", error)
    return []
  }

  return data || []
}

export const getUnreadNotificationCount = async (userId: string): Promise<number> => {
  const supabase = createClient()

  const { count, error } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("read", false)

  if (error) {
    console.error("Error fetching unread notification count:", error)
    return 0
  }

  return count || 0
}

export const createNotification = async (notification: {
  user_id: string
  message: string
  type?: DatabaseNotification["type"]
  category?: string
  action_url?: string
}): Promise<void> => {
  const supabase = createClient()

  const { error } = await supabase.from("notifications").insert(notification)
  if (error) {
    console.error("Error creating notification:", error)
  }
}

export const markNotificationRead = async (id: string): Promise<boolean> => {
  const supabase = createClient()

  const { error } = await supabase.from("notifications").update({ read: true }).eq("id", id)
  if (error) {
    console.error("Error marking notification read:", error)
    return false
  }
  return true
}

export const markAllNotificationsRead = async (userId: string): Promise<boolean> => {
  const supabase = createClient()

  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("user_id", userId)
    .eq("read", false)

  if (error) {
    console.error("Error marking all notifications read:", error)
    return false
  }
  return true
}

export const deleteNotificationById = async (id: string): Promise<boolean> => {
  const supabase = createClient()

  const { error } = await supabase.from("notifications").delete().eq("id", id)
  if (error) {
    console.error("Error deleting notification:", error)
    return false
  }
  return true
}

// Branch operations
export const getBranches = async (): Promise<DatabaseBranch[]> => {
  const supabase = createClient()

  const { data, error } = await supabase.from("branches").select("*").order("name")

  if (error) {
    console.error("Error fetching branches:", error)
    return []
  }

  return data || []
}

export const createBranch = async (
  branch: Omit<DatabaseBranch, "id" | "created_at">,
): Promise<DatabaseBranch | null> => {
  const supabase = createClient()

  const { data, error } = await supabase.from("branches").insert(branch).select().single()

  if (error) {
    console.error("Error creating branch:", error)
    return null
  }

  return data
}

export const updateBranch = async (id: string, updates: Partial<DatabaseBranch>): Promise<boolean> => {
  const supabase = createClient()

  const { error } = await supabase.from("branches").update(updates).eq("id", id)

  if (error) {
    console.error("Error updating branch:", error)
    return false
  }

  return true
}

export const deleteBranch = async (id: string): Promise<{ success: boolean; message?: string }> => {
  const supabase = createClient()

  const { error } = await supabase.from("branches").delete().eq("id", id)

  if (error) {
    // Foreign key violation -- assets or users still reference this branch.
    if (error.code === "23503") {
      return {
        success: false,
        message: "This branch still has assets or users assigned to it. Reassign them first.",
      }
    }
    console.error("Error deleting branch:", error)
    return { success: false, message: "Failed to delete branch." }
  }

  return { success: true }
}
