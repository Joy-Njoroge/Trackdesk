"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Bell, LogOut, Settings, UserIcon, LayoutDashboard, HardDrive, Ticket, Users, FileText, Building2, Menu } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { getUnreadNotificationCount } from "@/lib/database"
import { useRealtimeNotifications } from "@/lib/realtime"
import { toast } from "@/hooks/use-toast"

export function MainNav() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isAuthenticated, logout, isITAdmin, isITTechnician, isEmployee } = useAuth()
  const { notifications: liveNotifications } = useRealtimeNotifications()
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0)

  useEffect(() => {
    if (!user) {
      setUnreadNotificationsCount(0)
      return
    }
    getUnreadNotificationCount(user.id).then(setUnreadNotificationsCount)
    // liveNotifications.length changing means a new notification just arrived
    // over the realtime channel -- re-fetch the authoritative count rather
    // than trying to merge/dedupe against it locally.
  }, [user, liveNotifications.length])

  const handleLogout = async () => {
    await logout()
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out.",
    })
  }

  const getNavItems = () => {
    if (!isAuthenticated) {
      return []
    }

    const employeeNav = [
      { name: "Dashboard", href: "/employee", icon: LayoutDashboard },
      { name: "My Tickets", href: "/employee/tickets", icon: Ticket },
      { name: "My Assets", href: "/employee/assets", icon: HardDrive },
      { name: "My Requests", href: "/employee/requests", icon: FileText },
    ]

    const itNav = [
      { name: "IT Dashboard", href: "/it", icon: LayoutDashboard },
      { name: "Tickets", href: "/it/tickets", icon: Ticket },
      { name: "Assets", href: "/it/assets", icon: HardDrive },
      { name: "Requests", href: "/it/requests", icon: FileText },
    ]

    const adminNav = [
      { name: "User Management", href: "/it/users", icon: Users },
      { name: "Branches", href: "/it/branches", icon: Building2 },
    ]

    if (isITAdmin) {
      return [...itNav, ...adminNav]
    } else if (isITTechnician) {
      return itNav
    } else if (isEmployee) {
      return employeeNav
    }
    return []
  }

  const navItems = getNavItems()

  return (
    <div className="border-b bg-white px-4 py-3 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="container mx-auto flex h-10 items-center justify-between gap-2">
        <Link href="/" className="flex items-center space-x-2 shrink-0">
          <span className="text-xl font-bold text-gray-900 dark:text-gray-50">TrackDesk</span>
        </Link>
        <nav className="hidden md:flex items-center space-x-4">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-1 text-sm font-medium transition-colors hover:text-blue-600 dark:hover:text-blue-400",
                pathname.startsWith(item.href)
                  ? "text-blue-600 dark:text-blue-400"
                  : "text-gray-600 dark:text-gray-400",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </Link>
          ))}
        </nav>
        <div className="flex items-center space-x-2 md:space-x-4">
          {isAuthenticated && navItems.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-5 w-5 text-gray-700 dark:text-gray-200" />
                  <span className="sr-only">Open navigation menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                {navItems.map((item) => (
                  <DropdownMenuItem key={item.href} onClick={() => router.push(item.href)}>
                    <item.icon className="mr-2 h-4 w-4" />
                    <span>{item.name}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {isAuthenticated && (
            <>
              <Link href="/notifications" className="relative">
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700"
                >
                  <Bell className="h-5 w-5 text-gray-700 dark:text-gray-200" />
                  {unreadNotificationsCount > 0 && (
                    <Badge
                      variant="destructive"
                      className="absolute -top-1 -right-1 h-4 w-4 justify-center p-0 text-xs"
                    >
                      {unreadNotificationsCount}
                    </Badge>
                  )}
                  <span className="sr-only">Notifications</span>
                </Button>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user?.avatar || "/placeholder.svg?height=32&width=32&text=User"} />
                      <AvatarFallback>{user?.name.charAt(0).toUpperCase() || "U"}</AvatarFallback>
                    </Avatar>
                    <span className="sr-only">User menu</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="flex items-center justify-start gap-2 p-2">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user?.name}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                    </div>
                  </div>
                  <DropdownMenuItem onClick={() => router.push("/profile")}>
                    <UserIcon className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/settings")}>
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
          {!isAuthenticated && <Button onClick={() => router.push("/login")}>Login</Button>}
        </div>
      </div>
    </div>
  )
}
