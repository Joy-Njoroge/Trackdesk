"use client"

import { DialogTrigger } from "@/components/ui/dialog"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  mockUsers,
  mockNotifications,
  type User,
  simulateApiCall,
  mockSystemActivity,
  type UserStatus,
} from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { UserPlus, Eye, EyeOff, Users, Loader2 } from "lucide-react"
import { toast } from "@/hooks/use-toast"

export default function UserManagementPage() {
  const { user, isAuthenticated, isITAdmin, isLoading } = useAuth() // Ensure only IT Admin can access
  const router = useRouter()
  const [users, setUsers] = useState<User[]>(mockUsers)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false) // State for dialog open/close
  const [searchTerm, setSearchTerm] = useState("")
  const [isUpdatingUser, setIsUpdatingUser] = useState(false)

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isITAdmin)) {
      router.replace("/login") // Redirect if not authenticated or not IT Admin
    }
  }, [isAuthenticated, isITAdmin, isLoading, router])

  if (isLoading || !isAuthenticated || !isITAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading user management...</p>
      </div>
    )
  }

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.employeeId?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const handleUserStatusToggle = async (userId: string) => {
    setIsUpdatingUser(true)
    const targetUser = users.find((u) => u.id === userId)
    if (!targetUser) {
      toast({ title: "Error", description: "User not found.", variant: "destructive" })
      setIsUpdatingUser(false)
      return
    }

    const newStatus: UserStatus = targetUser.status === "active" ? "inactive" : "active" // Explicitly cast
    const updatedUser = { ...targetUser, status: newStatus }

    try {
      // Update mock data
      const index = mockUsers.findIndex((mu) => mu.id === userId)
      if (index !== -1) {
        mockUsers[index] = updatedUser
      }
      setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)))
      setSelectedUser(updatedUser) // Update selected user in dialog if open

      // Log system activity
      mockSystemActivity.push({
        id: `ACT${String(mockSystemActivity.length + 1).padStart(3, "0")}`,
        userId: user!.id,
        userName: user!.name,
        action: `User ${newStatus === "active" ? "Activation" : "Deactivation"}`,
        details: `${newStatus === "active" ? "Activated" : "Deactivated"} user ${targetUser.name} (${targetUser.email}).`,
        timestamp: new Date().toISOString(),
        category: "user",
      })

      await simulateApiCall(updatedUser)
      toast({
        title: "User Status Updated",
        description: `${targetUser.name}'s account is now ${newStatus}.`,
      })
    } catch (error) {
      toast({ title: "Error", description: "Failed to update user status.", variant: "destructive" })
    } finally {
      setIsUpdatingUser(false)
    }
  }

  const handlePasswordReset = async (userId: string) => {
    setIsUpdatingUser(true)
    const targetUser = users.find((u) => u.id === userId)
    if (!targetUser) {
      toast({ title: "Error", description: "User not found.", variant: "destructive" })
      setIsUpdatingUser(false)
      return
    }

    const newPassword = `temp${Math.floor(Math.random() * 9000) + 1000}`
    const updatedUser = { ...targetUser, password: newPassword } // Update password in mock data

    try {
      // Update mock data
      const index = mockUsers.findIndex((mu) => mu.id === userId)
      if (index !== -1) {
        mockUsers[index] = updatedUser
      }
      setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)))
      setSelectedUser(updatedUser) // Update selected user in dialog if open

      // Notify user about password reset
      mockNotifications.push({
        id: `NOTIF${String(mockNotifications.length + 1).padStart(3, "0")}`,
        userId: userId,
        message: `Your password has been reset by IT Admin. New temporary password: ${newPassword}`,
        type: "warning",
        read: false,
        createdAt: new Date().toISOString(),
        category: "system",
      })

      // Log system activity
      mockSystemActivity.push({
        id: `ACT${String(mockSystemActivity.length + 1).padStart(3, "0")}`,
        userId: user!.id,
        userName: user!.name,
        action: "Password Reset",
        details: `Reset password for user ${targetUser.name} (${targetUser.email}).`,
        timestamp: new Date().toISOString(),
        category: "user",
      })

      await simulateApiCall(updatedUser)
      toast({
        title: "Password Reset",
        description: `Password reset for ${targetUser.name}. New password: ${newPassword}`,
      })
    } catch (error) {
      toast({ title: "Error", description: "Failed to reset password.", variant: "destructive" })
    } finally {
      setIsUpdatingUser(false)
    }
  }

  const getRoleBadgeVariant = (role: User["role"]) => {
    switch (role) {
      case "admin":
        return "destructive"
      case "it_technician":
        return "default"
      default:
        return "secondary"
    }
  }

  return (
    <div className="flex flex-col w-full min-h-screen bg-gray-50">
      <MainNav />
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
              <Users className="w-8 h-8 text-blue-600" />
              User Management
            </h1>
            <p className="text-gray-600">Manage system users, roles, and access permissions</p>
          </div>
          {/* Add New User button - currently no form for this, but can be added later */}
          <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
            <UserPlus className="w-4 h-4 mr-2" />
            Add New User
          </Button>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>System Users</CardTitle>
            <CardDescription>Overview of all registered users in the system</CardDescription>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Label htmlFor="search">Search Users</Label>
                <Input
                  id="search"
                  placeholder="Search by name, email, or department..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Login</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-4 text-muted-foreground">
                      No users found matching your criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((userItem) => (
                    <TableRow key={userItem.id}>
                      <TableCell className="font-medium">{userItem.name}</TableCell>
                      <TableCell>{userItem.email}</TableCell>
                      <TableCell>{userItem.department}</TableCell>
                      <TableCell>
                        <Badge variant={getRoleBadgeVariant(userItem.role)}>
                          {userItem.role.replace("_", " ").toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell>{userItem.employeeId}</TableCell>
                      <TableCell>
                        <Badge variant={userItem.status === "active" ? "default" : "destructive"}>
                          {userItem.status.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {userItem.lastLogin ? new Date(userItem.lastLogin).toLocaleDateString() : "Never"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Dialog
                            open={selectedUser?.id === userItem.id && isEditDialogOpen}
                            onOpenChange={setIsEditDialogOpen}
                          >
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedUser(userItem)
                                  setIsEditDialogOpen(true)
                                }}
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[500px]">
                              <DialogHeader>
                                <DialogTitle>User Details: {selectedUser?.name}</DialogTitle>
                                <DialogDescription>Complete user information and system access</DialogDescription>
                              </DialogHeader>
                              {selectedUser && (
                                <div className="grid gap-4 py-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label>Full Name</Label>
                                      <Input value={selectedUser.name} readOnly className="bg-gray-100" />
                                    </div>
                                    <div>
                                      <Label>Email</Label>
                                      <Input value={selectedUser.email} readOnly className="bg-gray-100" />
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label>Department</Label>
                                      <Input value={selectedUser.department} readOnly className="bg-gray-100" />
                                    </div>
                                    <div>
                                      <Label>Employee ID</Label>
                                      <Input
                                        value={selectedUser.employeeId || "N/A"}
                                        readOnly
                                        className="bg-gray-100"
                                      />
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label>Role</Label>
                                      <Input
                                        value={selectedUser.role.replace("_", " ").toUpperCase()}
                                        readOnly
                                        className="bg-gray-100"
                                      />
                                    </div>
                                    <div>
                                      <Label>Status</Label>
                                      <Input
                                        value={selectedUser.status.toUpperCase()}
                                        readOnly
                                        className="bg-gray-100"
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <Label>Password (Admin Access)</Label>
                                    <div className="flex gap-2">
                                      <Input
                                        type={showPassword ? "text" : "password"}
                                        value={selectedUser.password || "N/A"}
                                        readOnly
                                        className="bg-gray-100"
                                      />
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setShowPassword(!showPassword)}
                                      >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                      </Button>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label>Created</Label>
                                      <Input
                                        value={new Date(selectedUser.createdAt).toLocaleDateString()}
                                        readOnly
                                        className="bg-gray-100"
                                      />
                                    </div>
                                    <div>
                                      <Label>Last Login</Label>
                                      <Input
                                        value={
                                          selectedUser.lastLogin
                                            ? new Date(selectedUser.lastLogin).toLocaleDateString()
                                            : "Never"
                                        }
                                        readOnly
                                        className="bg-gray-100"
                                      />
                                    </div>
                                  </div>
                                </div>
                              )}
                              <DialogFooter>
                                <Button
                                  variant="outline"
                                  onClick={() => selectedUser && handlePasswordReset(selectedUser.id)}
                                  disabled={isUpdatingUser}
                                >
                                  {isUpdatingUser ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  ) : (
                                    "Reset Password"
                                  )}
                                </Button>
                                <Button
                                  variant={selectedUser?.status === "active" ? "destructive" : "default"}
                                  onClick={() => selectedUser && handleUserStatusToggle(selectedUser.id)}
                                  disabled={isUpdatingUser}
                                >
                                  {isUpdatingUser ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  ) : selectedUser?.status === "active" ? (
                                    "Deactivate"
                                  ) : (
                                    "Activate"
                                  )}
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleUserStatusToggle(userItem.id)}
                            disabled={isUpdatingUser}
                          >
                            {isUpdatingUser && selectedUser?.id === userItem.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : userItem.status === "active" ? (
                              "Deactivate"
                            ) : (
                              "Activate"
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePasswordReset(userItem.id)}
                            disabled={isUpdatingUser}
                          >
                            {isUpdatingUser && selectedUser?.id === userItem.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              "Reset Password"
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
