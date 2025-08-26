"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { performanceMonitor, queryCache } from "@/lib/performance"
import { healthCheck } from "@/lib/database-optimized"
import { Activity, Database, Zap, Server } from "lucide-react"

export function PerformanceMonitor() {
  const [metrics, setMetrics] = useState<any>({})
  const [healthStatus, setHealthStatus] = useState<any>(null)
  const [isVisible, setIsVisible] = useState(false)

  const refreshMetrics = () => {
    setMetrics(performanceMonitor.getMetrics())
  }

  const checkHealth = async () => {
    const health = await healthCheck()
    setHealthStatus(health)
  }

  const clearCache = () => {
    queryCache.clear()
    performanceMonitor.clearMetrics()
    refreshMetrics()
  }

  useEffect(() => {
    refreshMetrics()
    checkHealth()

    const interval = setInterval(() => {
      refreshMetrics()
      checkHealth()
    }, 10000) // Update every 10 seconds

    return () => clearInterval(interval)
  }, [])

  if (!isVisible) {
    return (
      <Button onClick={() => setIsVisible(true)} className="fixed bottom-4 left-4 z-50" size="sm" variant="outline">
        <Activity className="w-4 h-4 mr-2" />
        Performance
      </Button>
    )
  }

  return (
    <div className="fixed bottom-4 left-4 z-50 w-96 max-h-96 overflow-y-auto">
      <Card className="shadow-lg">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Performance Monitor
            </CardTitle>
            <div className="flex gap-2">
              <Button onClick={clearCache} size="sm" variant="outline">
                Clear Cache
              </Button>
              <Button onClick={() => setIsVisible(false)} size="sm" variant="outline">
                ×
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Health Status */}
          {healthStatus && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4" />
                <span className="text-sm font-medium">System Health</span>
                <Badge variant={healthStatus.status === "healthy" ? "secondary" : "destructive"}>
                  {healthStatus.status}
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex justify-between">
                  <span>Database:</span>
                  <Badge variant={healthStatus.database ? "secondary" : "destructive"} className="text-xs">
                    {healthStatus.database ? "OK" : "Error"}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span>Cache Size:</span>
                  <span>{healthStatus.cache.size}</span>
                </div>
              </div>
            </div>
          )}

          {/* Performance Metrics */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4" />
              <span className="text-sm font-medium">Query Performance</span>
            </div>
            <div className="space-y-1 text-xs">
              {Object.entries(metrics).map(([operation, data]: [string, any]) => (
                <div key={operation} className="flex justify-between items-center">
                  <span className="truncate">{operation}:</span>
                  <div className="flex gap-1">
                    <Badge variant="outline" className="text-xs">
                      {data.average.toFixed(0)}ms
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {data.count}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cache Stats */}
          {healthStatus?.cache && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4" />
                <span className="text-sm font-medium">Cache Status</span>
              </div>
              <div className="text-xs">
                <div className="flex justify-between">
                  <span>Cached Queries:</span>
                  <span>{healthStatus.cache.size}</span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
