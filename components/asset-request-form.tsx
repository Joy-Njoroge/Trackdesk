"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "@/hooks/use-toast"
import {
  type AssetRequest,
  mockAssetRequests,
  mockUsers,
  simulateApiCall,
  mockSystemActivity,
  type SystemActivity,
  mockNotifications,
  type Notification,
} from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { Loader2 } from "lucide-react"

interface AssetRequestFormProps {
  initialData?: AssetRequest | null // For editing existing requests (IT view)
  onSuccess?: () => void
}

export default function AssetRequestForm({ initialData = null, onSuccess }: AssetRequestFormProps) {
  const router = useRouter()
  const { user, isAuthenticated, isEmployee, isLoading: authLoading } = useAuth()
  const [formData, setFormData] = useState<Partial<AssetRequest>>(
    initialData || {
      assetType: "",
      reason: "",
      urgency: "Medium",
      status: "Pending",
      resolutionNotes: "",
      assignedToTechnician: "",
    },
  )
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isEmployee)) {
      router.replace("/login")
    }
  }, [isAuthenticated, isEmployee, authLoading, router])

  useEffect(() => {
    if (initialData) {
      setFormData(initialData)
    }
  }, [initialData])

  if (authLoading || !isAuthenticated || !isEmployee) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading asset request form...</p>
      </div>
    )
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target
    setFormData((prev) => ({ ...prev, [id]: value }))
  }

  const handleSelectChange = (id: keyof AssetRequest, value: string) => {
    setFormData((prev) => ({ ...prev, [id]: value }))
  }

  const handleReviewerChange = (userId: string) => {
    const reviewer = mockUsers.find((u) => u.id === userId)
    setFormData((prev) => ({
      ...prev,
      assignedToTechnician: userId === "Unassigned" ? undefined : reviewer ? reviewer.name : undefined,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    if (!user) {
      toast({
        title: "Authentication Error",
        description: "You must be logged in to perform this action.",
        variant: "destructive",
      })
      setIsSubmitting(false)
      return
    }

    try {
      let updatedRequest: AssetRequest

      if (initialData) {
        // Simulate update (IT staff updating request)
        const index = mockAssetRequests.findIndex((req) => req.id === initialData.id)
        if (index !== -1) {
          updatedRequest = {
            ...mockAssetRequests[index],
            ...formData,
            resolvedAt:
              formData.status === "Approved" || formData.status === "Rejected" || formData.status === "Fulfilled"
                ? new Date().toISOString()
                : undefined,
          } as AssetRequest
          mockAssetRequests[index] = updatedRequest
        } else {
          throw new Error("Asset request not found for update.")
        }
        toast({
          title: "Request Updated",
          description: `Asset request ${initialData.id} has been updated.`,
        })

        // Log system activity
        const activity: SystemActivity = {
          id: `ACT${String(mockSystemActivity.length + 1).padStart(3, "0")}`,
          userId: user.id,
          userName: user.name,
          action: "Asset Request Update",
          details: `Updated asset request ${updatedRequest.id} (Status: ${updatedRequest.status}).`,
          timestamp: new Date().toISOString(),
          category: "request",
        }
        mockSystemActivity.push(activity)

        // Notify requester if status changes
        if (initialData.status !== updatedRequest.status) {
          const notification: Notification = {
            id: `NOTIF${String(mockNotifications.length + 1).padStart(3, "0")}`,
            userId: updatedRequest.requestedById,
            message: `Your asset request for '${updatedRequest.assetType}' is now ${updatedRequest.status}.`,
            type: updatedRequest.status === "Approved" || updatedRequest.status === "Fulfilled" ? "success" : "info",
            read: false,
            createdAt: new Date().toISOString(),
            category: "request",
            actionUrl: `/employee/requests/${updatedRequest.id}`,
          }
          mockNotifications.push(notification)
        }
      } else {
        // Simulate creation (Employee creating request)
        const newRequest: AssetRequest = {
          id: `REQ${String(mockAssetRequests.length + 1).padStart(3, "0")}`,
          assetType: formData.assetType || "Unknown",
          reason: formData.reason || "",
          urgency: formData.urgency || "Medium",
          requestedBy: user.name,
          requestedById: user.id,
          requestDate: new Date().toISOString(), // Ensure requestDate is set
          status: "Pending", // Always pending on creation
          assignedToTechnician: undefined,
          resolutionNotes: undefined,
          resolvedAt: undefined,
        } as AssetRequest
        mockAssetRequests.push(newRequest)
        updatedRequest = newRequest
        toast({
          title: "Request Submitted",
          description: `Your asset request ${newRequest.id} has been submitted.`,
        })

        // Log system activity
        const activity: SystemActivity = {
          id: `ACT${String(mockSystemActivity.length + 1).padStart(3, "0")}`,
          userId: user.id,
          userName: user.name,
          action: "Asset Request Creation",
          details: `Submitted new asset request for '${newRequest.assetType}'.`,
          timestamp: new Date().toISOString(),
          category: "request",
        }
        mockSystemActivity.push(activity)

        // Notify IT staff about new request
        mockUsers
          .filter((u) => u.role === "admin" || u.role === "it_technician")
          .forEach((itUser) => {
            const notification: Notification = {
              id: `NOTIF${String(mockNotifications.length + 1).padStart(3, "0")}`,
              userId: itUser.id,
              message: `New asset request for '${newRequest.assetType}' from ${newRequest.requestedBy} requires review.`,
              type: "warning",
              read: false,
              createdAt: new Date().toISOString(),
              category: "request",
              actionUrl: `/it/requests/${newRequest.id}`,
            }
            mockNotifications.push(notification)
          })
      }
      await simulateApiCall(updatedRequest)
      onSuccess?.()
      router.push("/employee/requests")
    } catch (error: any) {
      toast({
        title: "Error",
        description: `Failed to ${initialData ? "update" : "submit"} request: ${error.message || "Unknown error"}`,
        variant: "destructive",
      })
      console.error("Asset request form submission error:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const itTechnicians = mockUsers.filter((u) => u.role === "it_technician" && u.status === "active")

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle>{initialData ? "Review Asset Request" : "Submit New Asset Request"}</CardTitle>
        <CardDescription>
          {initialData ? `Review and update request ${initialData.id}.` : "Describe the asset you need and why."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 col-span-full">
            <Label htmlFor="assetType">Asset Type</Label>
            <Input
              id="assetType"
              value={formData.assetType || ""}
              onChange={handleChange}
              required
              readOnly={isSubmitting} // IT staff can't change type of existing request
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="urgency">Urgency</Label>
            <Select
              value={formData.urgency || "Medium"}
              onValueChange={(value) => handleSelectChange("urgency", value as AssetRequest["urgency"])}
              disabled={isSubmitting} // IT staff can't change urgency of existing request
            >
              <SelectTrigger id="urgency">
                <SelectValue placeholder="Select urgency" />
              </SelectTrigger>
              <SelectContent>
                {["Low", "Medium", "High"].map((urgency) => (
                  <SelectItem key={urgency} value={urgency}>
                    {urgency}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 col-span-full">
            <Label htmlFor="reason">Reason for Request</Label>
            <Textarea
              id="reason"
              value={formData.reason || ""}
              onChange={handleChange}
              className="min-h-[100px]"
              required
              readOnly={isSubmitting} // IT staff can't change reason of existing request
            />
          </div>
          <div className="col-span-full flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                </>
              ) : initialData ? (
                "Update Request"
              ) : (
                "Submit Request"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
