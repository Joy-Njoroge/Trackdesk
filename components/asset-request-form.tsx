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
  createAssetRequest,
  updateAssetRequest,
  getUsers,
  logActivity,
  type DatabaseAssetRequest,
  type DatabaseUser,
} from "@/lib/database"
import { useAuth } from "@/lib/auth"
import { Loader2 } from "lucide-react"

interface AssetRequestFormProps {
  initialData?: DatabaseAssetRequest | null
  onSuccess?: () => void
}

export default function AssetRequestForm({ initialData = null, onSuccess }: AssetRequestFormProps) {
  const router = useRouter()
  const { user, isAuthenticated, isEmployee, isLoading: authLoading } = useAuth()
  const [formData, setFormData] = useState<Partial<DatabaseAssetRequest>>({
    asset_type: initialData?.asset_type || "",
    justification: initialData?.justification || "",
    status: initialData?.status || "pending",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [itTechnicians, setItTechnicians] = useState<DatabaseUser[]>([])

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isEmployee)) {
      router.replace("/login")
    }
  }, [isAuthenticated, isEmployee, authLoading, router])

  useEffect(() => {
    const loadItTechnicians = async () => {
      const users = await getUsers()
      const itUsers = users.filter((u) => u.role === "it_technician" && u.status === "active")
      setItTechnicians(itUsers)
    }
    loadItTechnicians()
  }, [])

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

  const handleSelectChange = (id: keyof DatabaseAssetRequest, value: string) => {
    setFormData((prev) => ({ ...prev, [id]: value }))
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
      if (initialData) {
        const success = await updateAssetRequest(initialData.id, {
          asset_type: formData.asset_type || "",
          justification: formData.justification || "",
          status: formData.status || "pending",
          approved_by: formData.status === "approved" ? user.id : null,
        })

        if (success) {
          await logActivity({
            user_id: user.id,
            action: "Asset Request Updated",
            resource_type: "asset_request",
            resource_id: initialData.id,
            details: { status: formData.status, asset_type: formData.asset_type },
          })
          toast({
            title: "Request Updated",
            description: `Asset request has been updated successfully.`,
          })
        } else {
          throw new Error("Failed to update asset request")
        }
      } else {
        const newRequest = await createAssetRequest({
          requester_id: user.id,
          asset_type: formData.asset_type || "",
          justification: formData.justification || "",
          status: "pending",
          approved_by: null,
        })

        if (newRequest) {
          await logActivity({
            user_id: user.id,
            action: "Asset Request Created",
            resource_type: "asset_request",
            resource_id: newRequest.id,
            details: { asset_type: newRequest.asset_type },
          })
          toast({
            title: "Request Submitted",
            description: `Your asset request has been submitted successfully.`,
          })
        } else {
          throw new Error("Failed to create asset request")
        }
      }

      onSuccess?.()
      router.push("/employee/requests")
    } catch (error: any) {
      console.error("[v0] Asset request form error:", error)
      toast({
        title: "Error",
        description: `Failed to ${initialData ? "update" : "submit"} request.`,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle>{initialData ? "Review Asset Request" : "Submit New Asset Request"}</CardTitle>
        <CardDescription>
          {initialData ? `Review and update request.` : "Describe the asset you need and why."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="asset_type">Asset Type</Label>
            <Input
              id="asset_type"
              value={formData.asset_type || ""}
              onChange={handleChange}
              placeholder="e.g., Laptop, Monitor, Printer"
              required
              readOnly={!!initialData} // IT staff can't change type of existing request
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="justification">Justification</Label>
            <Textarea
              id="justification"
              value={formData.justification || ""}
              onChange={handleChange}
              placeholder="Explain why you need this asset and how it will be used"
              className="min-h-[100px]"
              required
              readOnly={!!initialData} // IT staff can't change justification of existing request
            />
          </div>

          {initialData && (
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status || "pending"}
                onValueChange={(value) => handleSelectChange("status", value)}
              >
                <SelectTrigger id="status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="fulfilled">Fulfilled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex justify-end gap-2">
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
