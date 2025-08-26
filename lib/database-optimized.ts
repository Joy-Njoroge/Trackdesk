import { createClient } from "@/lib/supabase/client"
import { createClient as createServerClient } from "@/lib/supabase/server"
import { performanceMonitor, queryCache, ErrorHandler, ConnectionMonitor } from "@/lib/performance"
import type { DatabaseUser, DatabaseAsset, DatabaseTicket } from "@/lib/database"

// Enhanced database operations with performance monitoring and caching
export class OptimizedDatabase {
  private static getClient(isServer = false) {
    ConnectionMonitor.incrementConnection()
    return isServer ? createServerClient() : createClient()
  }

  // Cached user operations
  static async getUsers(isServer = false, useCache = true): Promise<DatabaseUser[]> {
    const cacheKey = `users:all:${isServer ? "server" : "client"}`

    if (useCache) {
      const cached = queryCache.get(cacheKey)
      if (cached) return cached
    }

    const endTimer = performanceMonitor.startTimer("getUsers")

    try {
      const supabase = this.getClient(isServer)
      const { data, error } = await supabase.from("users").select("*").order("created_at", { ascending: false })

      if (error) throw error

      const result = data || []
      if (useCache) {
        queryCache.set(cacheKey, result, 300000) // Cache for 5 minutes
      }

      return result
    } catch (error) {
      ErrorHandler.logError(error, "getUsers")
      return []
    } finally {
      endTimer()
      ConnectionMonitor.decrementConnection()
    }
  }

  static async getUserById(id: string, isServer = false, useCache = true): Promise<DatabaseUser | null> {
    const cacheKey = `user:${id}:${isServer ? "server" : "client"}`

    if (useCache) {
      const cached = queryCache.get(cacheKey)
      if (cached) return cached
    }

    const endTimer = performanceMonitor.startTimer("getUserById")

    try {
      const supabase = this.getClient(isServer)
      const { data, error } = await supabase.from("users").select("*").eq("id", id).single()

      if (error) throw error

      if (useCache && data) {
        queryCache.set(cacheKey, data, 600000) // Cache for 10 minutes
      }

      return data
    } catch (error) {
      ErrorHandler.logError(error, "getUserById", id)
      return null
    } finally {
      endTimer()
      ConnectionMonitor.decrementConnection()
    }
  }

  // Optimized ticket operations with pagination
  static async getTicketsPaginated(
    page = 1,
    limit = 20,
    filters: { status?: string; priority?: string; assignedTo?: string } = {},
    isServer = false,
  ): Promise<{ data: DatabaseTicket[]; count: number; hasMore: boolean }> {
    const cacheKey = `tickets:page:${page}:${limit}:${JSON.stringify(filters)}:${isServer ? "server" : "client"}`

    const cached = queryCache.get(cacheKey)
    if (cached) return cached

    const endTimer = performanceMonitor.startTimer("getTicketsPaginated")

    try {
      const supabase = this.getClient(isServer)
      let query = supabase.from("tickets").select(
        `
          *,
          requester:requester_id(*),
          assigned_user:assigned_to(*),
          asset:asset_id(*)
        `,
        { count: "exact" },
      )

      // Apply filters
      if (filters.status) query = query.eq("status", filters.status)
      if (filters.priority) query = query.eq("priority", filters.priority)
      if (filters.assignedTo) query = query.eq("assigned_to", filters.assignedTo)

      const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .range((page - 1) * limit, page * limit - 1)

      if (error) throw error

      const result = {
        data: data || [],
        count: count || 0,
        hasMore: (count || 0) > page * limit,
      }

      queryCache.set(cacheKey, result, 60000) // Cache for 1 minute
      return result
    } catch (error) {
      ErrorHandler.logError(error, "getTicketsPaginated")
      return { data: [], count: 0, hasMore: false }
    } finally {
      endTimer()
      ConnectionMonitor.decrementConnection()
    }
  }

  // Batch operations for better performance
  static async createMultipleAssets(
    assets: Omit<DatabaseAsset, "id" | "created_at" | "updated_at">[],
    isServer = false,
  ): Promise<DatabaseAsset[]> {
    const endTimer = performanceMonitor.startTimer("createMultipleAssets")

    try {
      const supabase = this.getClient(isServer)
      const { data, error } = await supabase.from("assets").insert(assets).select()

      if (error) throw error

      // Invalidate cache
      queryCache.invalidate("assets")

      return data || []
    } catch (error) {
      ErrorHandler.logError(error, "createMultipleAssets")
      return []
    } finally {
      endTimer()
      ConnectionMonitor.decrementConnection()
    }
  }

  // Optimized dashboard stats with caching
  static async getDashboardStatsOptimized(isServer = false): Promise<{
    totalUsers: number
    totalAssets: number
    totalTickets: number
    openTickets: number
    pendingRequests: number
    performanceMetrics: any
  }> {
    const cacheKey = `dashboard:stats:${isServer ? "server" : "client"}`

    const cached = queryCache.get(cacheKey)
    if (cached) return cached

    const endTimer = performanceMonitor.startTimer("getDashboardStatsOptimized")

    try {
      const supabase = this.getClient(isServer)

      // Use Promise.allSettled for better error handling
      const results = await Promise.allSettled([
        supabase.from("users").select("*", { count: "exact", head: true }),
        supabase.from("assets").select("*", { count: "exact", head: true }),
        supabase.from("tickets").select("*", { count: "exact", head: true }),
        supabase.from("tickets").select("*", { count: "exact", head: true }).eq("status", "open"),
        supabase.from("asset_requests").select("*", { count: "exact", head: true }).eq("status", "pending"),
      ])

      const stats = {
        totalUsers: results[0].status === "fulfilled" ? results[0].value.count || 0 : 0,
        totalAssets: results[1].status === "fulfilled" ? results[1].value.count || 0 : 0,
        totalTickets: results[2].status === "fulfilled" ? results[2].value.count || 0 : 0,
        openTickets: results[3].status === "fulfilled" ? results[3].value.count || 0 : 0,
        pendingRequests: results[4].status === "fulfilled" ? results[4].value.count || 0 : 0,
        performanceMetrics: performanceMonitor.getMetrics(),
      }

      queryCache.set(cacheKey, stats, 30000) // Cache for 30 seconds
      return stats
    } catch (error) {
      ErrorHandler.logError(error, "getDashboardStatsOptimized")
      return {
        totalUsers: 0,
        totalAssets: 0,
        totalTickets: 0,
        openTickets: 0,
        pendingRequests: 0,
        performanceMetrics: {},
      }
    } finally {
      endTimer()
      ConnectionMonitor.decrementConnection()
    }
  }

  // Health check endpoint
  static async healthCheck(isServer = false): Promise<{
    status: "healthy" | "degraded" | "unhealthy"
    database: boolean
    cache: any
    performance: any
    connections: any
  }> {
    const endTimer = performanceMonitor.startTimer("healthCheck")

    try {
      const supabase = this.getClient(isServer)

      // Test database connection
      const { error } = await supabase.from("users").select("id").limit(1).single()
      const databaseHealthy = !error

      const result = {
        status: databaseHealthy ? ("healthy" as const) : ("unhealthy" as const),
        database: databaseHealthy,
        cache: queryCache.getStats(),
        performance: performanceMonitor.getMetrics(),
        connections: ConnectionMonitor.getStats(),
      }

      return result
    } catch (error) {
      ErrorHandler.logError(error, "healthCheck")
      return {
        status: "unhealthy" as const,
        database: false,
        cache: queryCache.getStats(),
        performance: performanceMonitor.getMetrics(),
        connections: ConnectionMonitor.getStats(),
      }
    } finally {
      endTimer()
      ConnectionMonitor.decrementConnection()
    }
  }
}

// Export optimized functions
export const {
  getUsers: getUsersOptimized,
  getUserById: getUserByIdOptimized,
  getTicketsPaginated,
  createMultipleAssets,
  getDashboardStatsOptimized,
  healthCheck,
} = OptimizedDatabase
