"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { mockNotifications, simulateApiCall, type Notification } from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { Bell, CheckCircle, Info, AlertTriangle, XCircle, Mail, Ticket, HardDrive, FileText, User } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

export function NotificationList() {
  const { user, isAuthenticated, isLoading } = useAuth()
  const router = useRouter()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login")
      return
    }

    if (user) {
      // Simulate fetching notifications for the current user
      setLoading(true)
      simulateApiCall(mockNotifications.filter((n) => n.userId === user.id))
        .then((data) => {
          setNotifications(
            data.sort(
              (a: Notification, b: Notification) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
            ),
          )
        })
        .catch((error) => {
          toast({
            title: "Error",
            description: "Failed to load notifications.",
            variant: "destructive",
          })
          console.error("Failed to load notifications:", error)
        })
        .finally(() => {
          setLoading(false)
        })
    }
  }, [user, isAuthenticated, isLoading, router])

  const handleMarkAsRead = async (id: string) => {
    const notificationToUpdate = notifications.find((n) => n.id === id)
    if (!notificationToUpdate || notificationToUpdate.read) return

    const updatedNotification = { ...notificationToUpdate, read: true }

    try {
      // Update mock data
      const index = mockNotifications.findIndex((n) => n.id === id)
      if (index !== -1) {
        mockNotifications[index] = updatedNotification
      }
      setNotifications((prev) => prev.map((n) => (n.id === id ? updatedNotification : n)))
      await simulateApiCall(updatedNotification)
      toast({
        title: "Notification Marked as Read",
        description: "The notification has been marked as read.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to mark notification as read.",
        variant: "destructive",
      })
      console.error("Failed to mark as read:", error)
    }
  }

  const handleNotificationClick = (notification: Notification) => {
    handleMarkAsRead(notification.id)
    if (notification.actionUrl) {
      router.push(notification.actionUrl)
    }
  }

  const getIconForNotificationType = (type: Notification["type"]) => {
    switch (type) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "info":
        return <Info className="h-5 w-5 text-blue-500" />
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-500" />
      default:
        return <Bell className="h-5 w-5 text-gray-500" />
    }
  }

  const getIconForNotificationCategory = (category: Notification["category"]) => {
    switch (category) {
      case "ticket":
        return <Ticket className="h-4 w-4 text-muted-foreground" />
      case "asset":
        return <HardDrive className="h-4 w-4 text-muted-foreground" />
      case "request":
        return <FileText className="h-4 w-4 text-muted-foreground" />
      case "user":
        return <User className="h-4 w-4 text-muted-foreground" />
      case "system":
        return <Mail className="h-4 w-4 text-muted-foreground" />
      default:
        return null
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

  return (
    <Card className="w-full max-w-3xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>Stay updated with your system alerts and activities.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {notifications.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No new notifications.</p>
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
              <div className="flex-shrink-0">{getIconForNotificationType(notification.type)}</div>
              <div className="flex-1">
                <p className={cn("font-medium", notification.read ? "text-gray-700" : "text-gray-900")}>
                  {notification.message}
                </p>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                  {getIconForNotificationCategory(notification.category)}
                  <span>{new Date(notification.createdAt).toLocaleString()}</span>
                </div>
              </div>
              {!notification.read && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation() // Prevent triggering parent onClick
                    handleMarkAsRead(notification.id)
                  }}
                  className="flex-shrink-0"
                >
                  Mark as Read
                </Button>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
