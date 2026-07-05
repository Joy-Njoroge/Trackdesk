"use client"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog"
import { getUsers, updateUser, logActivity, type DatabaseUser } from "@/lib/database"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { UserPlus, Eye, Users, Loader2, Copy, Check } from "lucide-react"
import { toast } from "@/hooks/use-toast"

type Role = DatabaseUser["role"]

export default function UserManagementPage() {
  const { user, isAuthenticated, isITAdmin, isLoading } = useAuth()
  const router = useRouter()
  const [users, setUsers] = useState<DatabaseUser[]>([])
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [selectedUser, setSelectedUser] = useState<DatabaseUser | null>(null)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editDepartment, setEditDepartment] = useState("")
  const [editRole, setEditRole] = useState<Role>("employee")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [newUser, setNewUser] = useState({ name: "", email: "", department: "", role: "employee" as Role })
  const [searchTerm, setSearchTerm] = useState("")
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null)
  const [isCreatingUser, setIsCreatingUser] = useState(false)
  const [tempPassword, setTempPassword] = useState<{ name: string; password: string } | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isITAdmin)) {
      router.replace("/login")
      return
    }
    if (!isLoading && isAuthenticated && isITAdmin) {
      loadUsers()
    }
  }, [isAuthenticated, isITAdmin, isLoading, router])

  const loadUsers = async () => {
    setLoadingUsers(true)
    const data = await getUsers()
    setUsers(data)
    setLoadingUsers(false)
  }

  if (isLoading || loadingUsers || !isAuthenticated || !isITAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        <p>Loading user management...</p>
      </div>
    )
  }

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.department && u.department.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (u.employee_id && u.employee_id.toLowerCase().includes(searchTerm.toLowerCase())),
  )

  const openEditDialog = (userItem: DatabaseUser) => {
    setSelectedUser(userItem)
    setEditDepartment(userItem.department || "")
    setEditRole(userItem.role)
    setIsEditDialogOpen(true)
  }

  const handleSaveEdit = async () => {
    if (!selectedUser) return
    setUpdatingUserId(selectedUser.id)
    try {
      const success = await updateUser(selectedUser.id, { department: editDepartment, role: editRole })
      if (!success) throw new Error("Failed to update user")

      await logActivity({
        user_id: user!.id,
        action: "User Updated",
        resource_type: "user",
        resource_id: selectedUser.id,
        details: { name: selectedUser.name, department: editDepartment, role: editRole },
      })

      toast({ title: "User Updated", description: `${selectedUser.name}'s details have been saved.` })
      setIsEditDialogOpen(false)
      await loadUsers()
    } catch (error) {
      toast({ title: "Error", description: "Failed to update user.", variant: "destructive" })
    } finally {
      setUpdatingUserId(null)
    }
  }

  const handleUserStatusToggle = async (targetUser: DatabaseUser) => {
    setUpdatingUserId(targetUser.id)
    const newStatus = targetUser.status === "active" ? "inactive" : "active"
    try {
      const success = await updateUser(targetUser.id, { status: newStatus })
      if (!success) throw new Error("Failed to update status")

      await logActivity({
        user_id: user!.id,
        action: newStatus === "active" ? "User Activation" : "User Deactivation",
        resource_type: "user",
        resource_id: targetUser.id,
        details: { name: targetUser.name, email: targetUser.email },
      })

      toast({ title: "User Status Updated", description: `${targetUser.name}'s account is now ${newStatus}.` })
      setSelectedUser((prev) => (prev && prev.id === targetUser.id ? { ...prev, status: newStatus } : prev))
      await loadUsers()
    } catch (error) {
      toast({ title: "Error", description: "Failed to update user status.", variant: "destructive" })
    } finally {
      setUpdatingUserId(null)
    }
  }

  const handleResetPassword = async (targetUser: DatabaseUser) => {
    setUpdatingUserId(targetUser.id)
    try {
      const res = await fetch(`/api/admin/users/${targetUser.id}/reset-password`, { method: "POST" })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || "Failed to reset password")

      await logActivity({
        user_id: user!.id,
        action: "Password Reset",
        resource_type: "user",
        resource_id: targetUser.id,
        details: { name: targetUser.name, email: targetUser.email },
      })

      setTempPassword({ name: targetUser.name, password: body.tempPassword })
    } catch (error) {
      toast({ title: "Error", description: "Failed to reset password.", variant: "destructive" })
    } finally {
      setUpdatingUserId(null)
    }
  }

  const handleCreateUser = async () => {
    if (!newUser.name.trim() || !newUser.email.trim()) {
      toast({ title: "Error", description: "Name and email are required.", variant: "destructive" })
      return
    }
    setIsCreatingUser(true)
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || "Failed to create user")

      await logActivity({
        user_id: user!.id,
        action: "User Created",
        resource_type: "user",
        resource_id: body.userId,
        details: { name: newUser.name, email: newUser.email, role: newUser.role },
      })

      setIsAddDialogOpen(false)
      setTempPassword({ name: newUser.name, password: body.tempPassword })
      setNewUser({ name: "", email: "", department: "", role: "employee" })
      await loadUsers()
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to create user.", variant: "destructive" })
    } finally {
      setIsCreatingUser(false)
    }
  }

  const getRoleBadgeVariant = (role: Role) => {
    switch (role) {
      case "it_admin":
        return "destructive" as const
      case "it_technician":
        return "default" as const
      default:
        return "secondary" as const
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
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
                <UserPlus className="w-4 h-4 mr-2" />
                Add New User
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[450px]">
              <DialogHeader>
                <DialogTitle>Add New User</DialogTitle>
                <DialogDescription>
                  Creates the account immediately with a temporary password you'll relay to them directly.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div>
                  <Label htmlFor="new-name">Full Name</Label>
                  <Input
                    id="new-name"
                    value={newUser.name}
                    onChange={(e) => setNewUser((prev) => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="new-email">Email</Label>
                  <Input
                    id="new-email"
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser((prev) => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="new-department">Department</Label>
                  <Input
                    id="new-department"
                    value={newUser.department}
                    onChange={(e) => setNewUser((prev) => ({ ...prev, department: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="new-role">Role</Label>
                  <Select
                    value={newUser.role}
                    onValueChange={(value: Role) => setNewUser((prev) => ({ ...prev, role: value }))}
                  >
                    <SelectTrigger id="new-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="employee">Employee</SelectItem>
                      <SelectItem value="it_technician">IT Technician</SelectItem>
                      <SelectItem value="it_admin">IT Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleCreateUser} disabled={isCreatingUser}>
                  {isCreatingUser ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Create User
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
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
                  filteredUsers.map((userItem) => {
                    const isSelf = userItem.id === user?.id
                    return (
                      <TableRow key={userItem.id}>
                        <TableCell className="font-medium">
                          {userItem.name}
                          {isSelf && <span className="text-xs text-muted-foreground"> (You)</span>}
                        </TableCell>
                        <TableCell>{userItem.email}</TableCell>
                        <TableCell>{userItem.department || "N/A"}</TableCell>
                        <TableCell>
                          <Badge variant={getRoleBadgeVariant(userItem.role)}>
                            {userItem.role.replace("_", " ").toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell>{userItem.employee_id || "N/A"}</TableCell>
                        <TableCell>
                          <Badge variant={userItem.status === "active" ? "default" : "destructive"}>
                            {userItem.status.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {userItem.last_login ? new Date(userItem.last_login).toLocaleDateString() : "Never"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" size="sm" onClick={() => openEditDialog(userItem)}>
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleUserStatusToggle(userItem)}
                              disabled={updatingUserId === userItem.id || isSelf}
                              title={isSelf ? "You can't deactivate your own account" : undefined}
                            >
                              {userItem.status === "active" ? "Deactivate" : "Activate"}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleResetPassword(userItem)}
                              disabled={updatingUserId === userItem.id}
                            >
                              Reset Password
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>User Details: {selectedUser?.name}</DialogTitle>
              <DialogDescription>Edit role and department, or manage access below.</DialogDescription>
            </DialogHeader>
            {selectedUser && (
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Full Name</Label>
                    <Input value={selectedUser.name} readOnly className="bg-gray-100 text-gray-900" />
                  </div>
                  <div>
                    <Label>Email</Label>
                    <Input value={selectedUser.email} readOnly className="bg-gray-100 text-gray-900" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-department">Department</Label>
                    <Input
                      id="edit-department"
                      value={editDepartment}
                      onChange={(e) => setEditDepartment(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Employee ID</Label>
                    <Input value={selectedUser.employee_id || "N/A"} readOnly className="bg-gray-100 text-gray-900" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-role">Role</Label>
                    <Select
                      value={editRole}
                      onValueChange={(value: Role) => setEditRole(value)}
                      disabled={selectedUser.id === user?.id}
                    >
                      <SelectTrigger id="edit-role">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="employee">Employee</SelectItem>
                        <SelectItem value="it_technician">IT Technician</SelectItem>
                        <SelectItem value="it_admin">IT Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Status</Label>
                    <Input value={selectedUser.status.toUpperCase()} readOnly className="bg-gray-100 text-gray-900" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Created</Label>
                    <Input
                      value={new Date(selectedUser.created_at).toLocaleDateString()}
                      readOnly
                      className="bg-gray-100 text-gray-900"
                    />
                  </div>
                  <div>
                    <Label>Last Login</Label>
                    <Input
                      value={selectedUser.last_login ? new Date(selectedUser.last_login).toLocaleDateString() : "Never"}
                      readOnly
                      className="bg-gray-100 text-gray-900"
                    />
                  </div>
                </div>
              </div>
            )}
            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => selectedUser && handleResetPassword(selectedUser)}
                disabled={updatingUserId === selectedUser?.id}
              >
                Reset Password
              </Button>
              <Button
                variant={selectedUser?.status === "active" ? "destructive" : "default"}
                onClick={() => selectedUser && handleUserStatusToggle(selectedUser)}
                disabled={updatingUserId === selectedUser?.id || selectedUser?.id === user?.id}
              >
                {selectedUser?.status === "active" ? "Deactivate" : "Activate"}
              </Button>
              <Button onClick={handleSaveEdit} disabled={updatingUserId === selectedUser?.id}>
                {updatingUserId === selectedUser?.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!tempPassword} onOpenChange={() => setTempPassword(null)}>
          <DialogContent className="sm:max-w-[420px]">
            <DialogHeader>
              <DialogTitle>Temporary Password</DialogTitle>
              <DialogDescription>
                This is shown once. Relay it to {tempPassword?.name} directly so they can log in and should change it.
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2 rounded-md bg-gray-100 p-3 font-mono text-lg text-gray-900">
              {tempPassword?.password}
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto"
                onClick={() => {
                  if (tempPassword) {
                    navigator.clipboard.writeText(tempPassword.password)
                    setCopied(true)
                    setTimeout(() => setCopied(false), 2000)
                  }
                }}
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  )
}
