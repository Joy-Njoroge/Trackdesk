// Performance monitoring and optimization utilities
export class PerformanceMonitor {
  private static instance: PerformanceMonitor
  private metrics: Map<string, number[]> = new Map()

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor()
    }
    return PerformanceMonitor.instance
  }

  startTimer(operation: string): () => void {
    const startTime = performance.now()

    return () => {
      const endTime = performance.now()
      const duration = endTime - startTime

      if (!this.metrics.has(operation)) {
        this.metrics.set(operation, [])
      }

      const operationMetrics = this.metrics.get(operation)!
      operationMetrics.push(duration)

      // Keep only last 100 measurements
      if (operationMetrics.length > 100) {
        operationMetrics.shift()
      }

      // Log slow operations (> 1 second)
      if (duration > 1000) {
        console.warn(`Slow operation detected: ${operation} took ${duration.toFixed(2)}ms`)
      }
    }
  }

  getAverageTime(operation: string): number {
    const metrics = this.metrics.get(operation)
    if (!metrics || metrics.length === 0) return 0

    return metrics.reduce((sum, time) => sum + time, 0) / metrics.length
  }

  getMetrics(): Record<string, { average: number; count: number; max: number; min: number }> {
    const result: Record<string, { average: number; count: number; max: number; min: number }> = {}

    this.metrics.forEach((times, operation) => {
      if (times.length > 0) {
        result[operation] = {
          average: times.reduce((sum, time) => sum + time, 0) / times.length,
          count: times.length,
          max: Math.max(...times),
          min: Math.min(...times),
        }
      }
    })

    return result
  }

  clearMetrics(): void {
    this.metrics.clear()
  }
}

// Cache implementation for database queries
class QueryCache {
  private cache: Map<string, { data: any; timestamp: number; ttl: number }> = new Map()
  private static instance: QueryCache

  static getInstance(): QueryCache {
    if (!QueryCache.instance) {
      QueryCache.instance = new QueryCache()
    }
    return QueryCache.instance
  }

  set(key: string, data: any, ttlMs = 300000): void {
    // Default 5 minutes
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttlMs,
    })
  }

  get(key: string): any | null {
    const cached = this.cache.get(key)
    if (!cached) return null

    if (Date.now() - cached.timestamp > cached.ttl) {
      this.cache.delete(key)
      return null
    }

    return cached.data
  }

  invalidate(pattern: string): void {
    const keys = Array.from(this.cache.keys())
    keys.forEach((key) => {
      if (key.includes(pattern)) {
        this.cache.delete(key)
      }
    })
  }

  clear(): void {
    this.cache.clear()
  }

  getStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    }
  }
}

export const queryCache = QueryCache.getInstance()
export const performanceMonitor = PerformanceMonitor.getInstance()

// Error handling utilities
export class ErrorHandler {
  static logError(error: any, context: string, userId?: string): void {
    const errorInfo = {
      message: error.message || "Unknown error",
      stack: error.stack,
      context,
      userId,
      timestamp: new Date().toISOString(),
      userAgent: typeof window !== "undefined" ? window.navigator.userAgent : "Server",
    }

    console.error("Application Error:", errorInfo)

    // In production, you would send this to an error tracking service
    if (process.env.NODE_ENV === "production") {
      // Example: Send to error tracking service
      // errorTrackingService.captureException(error, errorInfo)
    }
  }

  static async handleAsyncError<T>(operation: () => Promise<T>, context: string, fallback?: T): Promise<T | null> {
    try {
      return await operation()
    } catch (error) {
      this.logError(error, context)
      return fallback || null
    }
  }
}

// Database connection pool monitoring
export class ConnectionMonitor {
  private static connectionCount = 0
  private static maxConnections = 0

  static incrementConnection(): void {
    this.connectionCount++
    this.maxConnections = Math.max(this.maxConnections, this.connectionCount)
  }

  static decrementConnection(): void {
    this.connectionCount = Math.max(0, this.connectionCount - 1)
  }

  static getStats(): { current: number; max: number } {
    return {
      current: this.connectionCount,
      max: this.maxConnections,
    }
  }

  static reset(): void {
    this.connectionCount = 0
    this.maxConnections = 0
  }
}
