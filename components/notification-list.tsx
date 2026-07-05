"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotificationById,
  type DatabaseNotification,
} from "@/lib/database"
import { useAuth } from "@/lib/auth"
import { useRealtimeNotifications } from "@/lib/realtime"
import { useRouter } from "next/navigation"
import { Bell, CheckCircle, Info, AlertTriangle, XCircle, Mail, Ticket, HardDrive, FileText, Trash2 } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

export function NotificationList() {
  const { user, isAuthenticated, isLoading } = useAuth()
  const router = useRouter()
  const { notifications: liveNotifications } = useRealtimeNotifications()
  const [notifications, setNotifications] = useState<DatabaseNotification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login")
      return
    }
    if (user) {
      setLoading(true)
      getNotifications(user.id)
        .then(setNotifications)
        .finally(() => setLoading(false))
    }
  }, [user, isAuthenticated, isLoading, router])

  useEffect(() => {
    if (liveNotifications.length === 0) return
    setNotifications((prev) => {
      const existingIds = new Set(prev.map((n) => n.id))
      const newOnes = liveNotifications.filter((n) => !existingIds.has(n.id))
      return newOnes.length === 0 ? prev : [...newOnes, ...prev]
    })
  }, [liveNotifications])

  const handleMarkAsRead = async (id: string) => {
    const target = notifications.find((n) => n.id === id)
    if (!target || target.read) return

    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
    const success = await markNotificationRead(id)
    if (!success) {
      toast({ title: "Error", description: "Failed to mark notification as read.", variant: "destructive" })
    }
  }

  const handleMarkAllAsRead = async () => {
    if (!user) return
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    const success = await markAllNotificationsRead(user.id)
    if (success) {
      toast({ title: "Notifications Updated", description: "All notifications marked as read." })
    }
  }

  const handleDelete = async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
    const success = await deleteNotificationById(id)
    if (success) {
      toast({ title: "Notification Deleted", description: "Notification removed." })
    }
  }

  const handleNotificationClick = (notification: DatabaseNotification) => {
    handleMarkAsRead(notification.id)
    if (notification.action_url) {
      router.push(notification.action_url)
    }
  }

  const getIconForType = (type: DatabaseNotification["type"]) => {
    switch (type) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-500" />
      default:
        return <Info className="h-5 w-5 text-blue-500" />
    }
  }

  const getIconForCategory = (category: string | null) => {
    switch (category) {
      case "ticket":
        return <Ticket className="h-4 w-4 text-muted-foreground" />
      case "asset":
        return <HardDrive className="h-4 w-4 text-muted-foreground" />
      case "request":
        return <FileText className="h-4 w-4 text-muted-foreground" />
      case "system":
        return <Mail className="h-4 w-4 text-muted-foreground" />
      default:
        return <Bell className="h-4 w-4 text-muted-foreground" />
    }
  }

  if (loading) {
    return (
      <Card className="w-full max-w-3xl mx-auto shadow-lg">
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
          <CardDescription>Stay updated with your system alerts and activities.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-48">
          <p className="text-muted-foreground">Loading notifications...</p>
        </CardContent>
      </Card>
    )
  }

  const unreadCount = notifications.filter((n) => !n.read).length

  return (
    <Card className="w-full max-w-3xl mx-auto shadow-lg">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Notifications</CardTitle>
          <CardDescription>Stay updated with your system alerts and activities.</CardDescription>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={handleMarkAllAsRead}>
            Mark all as read
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {notifications.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No notifications yet.</p>
        ) : (
          notifications.map((notification) => (
            <div
              key={notification.id}
              className={cn(
                "flex items-start gap-4 rounded-md p-4 transition-colors",
                notification.read
                  ? "bg-gray-50 text-gray-600"
                  : "bg-blue-50 text-gray-900 hover:bg-blue-100 cursor-pointer",
              )}
              onClick={() => handleNotificationClick(notification)}
            >
              <div className="flex-shrink-0">{getIconForType(notification.type)}</div>
              <div className="flex-1">
                <p className={cn("font-medium", notification.read ? "text-gray-700" : "text-gray-900")}>
                  {notification.message}
                </p>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                  {getIconForCategory(notification.category)}
                  <span>{new Date(notification.created_at).toLocaleString()}</span>
                </div>
              </div>
              <div className="flex flex-shrink-0 gap-1">
                {!notification.read && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleMarkAsRead(notification.id)
                    }}
                  >
                    Mark as Read
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete(notification.id)
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
