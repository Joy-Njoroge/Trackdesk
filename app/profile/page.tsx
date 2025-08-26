"use client"

import type React from "react"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Loader2, UserIcon, Mail, Building, BadgeIcon as IdCard, Calendar } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { mockUsers, simulateApiCall } from "@/lib/data"

export default function ProfilePage() {
  const { user, isAuthenticated, isLoading, login } = useAuth()
  const router = useRouter()
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    department: user?.department || "",
    employeeId: user?.employeeId || "",
  })
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login")
    }
  }, [isAuthenticated, isLoading, router])

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name,
        email: user.email,
        department: user.department,
        employeeId: user.employeeId || "",
      })
    }
  }, [user])

  if (isLoading || !isAuthenticated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
        <p className="ml-4 text-lg text-gray-700">Loading profile...</p>
      </div>
    )
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target
    setFormData((prev) => ({ ...prev, [id]: value }))
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      // Simulate API call to update user data
      const updatedUser = {
        ...user,
        name: formData.name,
        email: formData.email,
        department: formData.department,
        employeeId: formData.employeeId,
      }

      // Update mock data
      const userIndex = mockUsers.findIndex((u) => u.id === user.id)
      if (userIndex !== -1) {
        mockUsers[userIndex] = updatedUser
      }

      await simulateApiCall(updatedUser)
      // Re-login to update auth context with new user data (in a real app, this would be a refresh token or direct context update)
      // For mock, we'll just update the local user state if possible or prompt re-login
      // For simplicity in mock, we'll just show success and rely on next page load for full refresh if needed
      toast({
        title: "Profile Updated",
        description: "Your profile information has been successfully updated.",
      })
      setIsEditing(false)
      // A more robust solution would involve updating the user object in the AuthContext directly
      // For now, we'll just rely on the next page load or manual refresh to show changes
      // If the user object in AuthContext is mutable, we could do: user.name = formData.name; etc.
    } catch (error) {
      toast({
        title: "Update Failed",
        description: "There was an error updating your profile. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex flex-col w-full min-h-screen bg-gray-50">
      <MainNav />
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
              <UserIcon className="w-8 h-8 text-blue-600" />
              My Profile
            </h1>
            <p className="text-gray-600">Manage your personal information and account settings</p>
          </div>
          <Button onClick={() => setIsEditing(!isEditing)} variant={isEditing ? "secondary" : "default"}>
            {isEditing ? "Cancel" : "Edit Profile"}
          </Button>
        </div>

        <Card className="w-full max-w-3xl mx-auto shadow-lg">
          <CardHeader className="flex flex-col items-center text-center">
            <Avatar className="h-24 w-24 mb-4 border-4 border-blue-200">
              <AvatarImage src={user.avatar || "/placeholder.svg?height=96&width=96&text=User"} />
              <AvatarFallback className="text-4xl">{user.name.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <CardTitle className="text-2xl">{user.name}</CardTitle>
            <CardDescription className="text-md text-gray-600">
              {user.role.replace("_", " ").toUpperCase()}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="name" className="flex items-center gap-2">
                  <UserIcon className="h-4 w-4 text-muted-foreground" /> Full Name
                </Label>
                <Input id="name" value={formData.name} onChange={handleChange} readOnly={!isEditing} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" /> Email
                </Label>
                <Input id="email" type="email" value={formData.email} onChange={handleChange} readOnly={!isEditing} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="department" className="flex items-center gap-2">
                  <Building className="h-4 w-4 text-muted-foreground" /> Department
                </Label>
                <Input id="department" value={formData.department} onChange={handleChange} readOnly={!isEditing} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="employeeId" className="flex items-center gap-2">
                  <IdCard className="h-4 w-4 text-muted-foreground" /> Employee ID
                </Label>
                <Input id="employeeId" value={formData.employeeId} onChange={handleChange} readOnly={!isEditing} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="createdAt" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" /> Member Since
                </Label>
                <Input id="createdAt" value={new Date(user.createdAt).toLocaleDateString()} readOnly />
              </div>
              <div className="space-y-1">
                <Label htmlFor="lastLogin" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" /> Last Login
                </Label>
                <Input id="lastLogin" value={new Date(user.lastLogin).toLocaleString()} readOnly />
              </div>
            </div>
            {isEditing && (
              <Button onClick={handleSave} disabled={isSaving} className="w-full md:w-auto md:self-end">
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
