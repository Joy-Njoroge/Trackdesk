"use client"
import { MainNav } from "@/components/main-nav"
import { NotificationList } from "@/components/notification-list"
import { mockNotifications, simulateApiCall, type Notification } from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Bell, CheckCircle } from "lucide-react"
import { toast } from "@/hooks/use-toast"

export default function NotificationsPage() {
  const { user, isAuthenticated, isLoading } = useAuth()
  const router = useRouter()
  const [notifications, setNotifications] = useState<Notification[]>([])

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login")
    } else if (user) {
      // Filter notifications relevant to the current user
      const userSpecificNotifications = mockNotifications.filter((n) => n.userId === user.id)
      setNotifications(userSpecificNotifications)
    }
  }, [isAuthenticated, isLoading, router, user])

  if (isLoading || !isAuthenticated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading notifications...</p>
      </div>
    )
  }

  const markAsRead = async (id: string) => {
    const updatedNotifications = notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
    setNotifications(updatedNotifications)
    // Simulate API call to update backend
    await simulateApiCall(null)
    toast({ title: "Notification Updated", description: "Marked as read." })
  }

  const markAllAsRead = async () => {
    const updatedNotifications = notifications.map((n) => ({ ...n, read: true }))
    setNotifications(updatedNotifications)
    // Simulate API call
    await simulateApiCall(null)
    toast({ title: "Notifications Updated", description: "All notifications marked as read." })
  }

  const deleteNotification = async (id: string) => {
    const updatedNotifications = notifications.filter((n) => n.id !== id)
    setNotifications(updatedNotifications)
    // Remove from mock data
    const index = mockNotifications.findIndex((n) => n.id === id)
    if (index !== -1) {
      mockNotifications.splice(index, 1)
    }
    // Simulate API call
    await simulateApiCall(null)
    toast({ title: "Notification Deleted", description: "Notification removed." })
  }

  const getNotificationIcon = (type: Notification["type"]) => {
    switch (type) {
      case "info":
        return <Bell className="h-5 w-5 text-blue-500" />
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "warning":
        return <Bell className="h-5 w-5 text-orange-500" />
      case "error":
        return <Bell className="h-5 w-5 text-red-500" />
      default:
        return <Bell className="h-5 w-5 text-gray-500" />
    }
  }

  const unreadNotifications = notifications.filter((n) => !n.read)
  const readNotifications = notifications.filter((n) => n.read)

  return (
    <div className="flex flex-col w-full min-h-screen bg-gray-50">
      <MainNav />
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
        <h1 className="text-3xl font-bold tracking-tight text-gray-800">Notifications</h1>
        <NotificationList
          notifications={notifications}
          markAsRead={markAsRead}
          deleteNotification={deleteNotification}
        />
      </main>
    </div>
  )
}
