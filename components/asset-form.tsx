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
import { createAsset, updateAsset, findOrCreateUserByName, logActivity, type DatabaseAsset } from "@/lib/database"
import { useAuth } from "@/lib/auth"
import { Loader2 } from "lucide-react"

interface AssetFormProps {
  initialData?: DatabaseAsset | null
  onSuccess?: () => void
}

export default function AssetForm({ initialData = null, onSuccess }: AssetFormProps) {
  const { user, isAuthenticated, isITStaff, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [formData, setFormData] = useState<Partial<DatabaseAsset>>({
    name: initialData?.name || "",
    type: initialData?.type || "",
    model: initialData?.model || "",
    serial_number: initialData?.serial_number || "",
    condition: initialData?.condition || "excellent",
    location: initialData?.location || "",
    notes: initialData?.notes || "",
    status: initialData?.status || "available",
    purchase_date: initialData?.purchase_date ? new Date(initialData.purchase_date).toISOString().split("T")[0] : "",
    warranty_expiry: initialData?.warranty_expiry
      ? new Date(initialData.warranty_expiry).toISOString().split("T")[0]
      : "",
    assigned_date: initialData?.assigned_date ? new Date(initialData.assigned_date).toISOString().split("T")[0] : "",
  })
  const [assignedToName, setAssignedToName] = useState(initialData?.assigned_user?.name || "")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isITStaff)) {
      router.replace("/login")
    }
  }, [isAuthenticated, isITStaff, authLoading, router])

  if (authLoading || !isAuthenticated || !isITStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading asset form...</p>
      </div>
    )
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target
    setFormData((prev) => ({ ...prev, [id]: value }))
  }

  const handleSelectChange = (id: keyof DatabaseAsset, value: string) => {
    setFormData((prev) => ({ ...prev, [id]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    if (!user) {
      toast({ title: "Error", description: "User not authenticated.", variant: "destructive" })
      setLoading(false)
      return
    }

    try {
      let status = (formData.status as "available" | "assigned" | "maintenance" | "retired") || "available"
      let assignedTo: string | null = null

      // An asset under maintenance or retired shouldn't carry an active assignee --
      // clear it instead of silently leaving assigned_to set while status says otherwise.
      if (status === "maintenance" || status === "retired") {
        if (assignedToName.trim()) {
          toast({
            title: "Assignment cleared",
            description: "Assets marked as maintenance or retired can't have an assignee.",
          })
        }
      } else {
        assignedTo = await findOrCreateUserByName(assignedToName)
        status = assignedTo ? "assigned" : "available"
      }

      if (initialData) {
        const success = await updateAsset(initialData.id, {
          name: formData.name || "",
          type: formData.type || "",
          model: formData.model || null,
          serial_number: formData.serial_number || null,
          condition: (formData.condition as "excellent" | "good" | "fair" | "poor") || "excellent",
          location: formData.location || null,
          notes: formData.notes || null,
          status,
          purchase_date: formData.purchase_date || null,
          warranty_expiry: formData.warranty_expiry || null,
          assigned_to: assignedTo,
          assigned_date: formData.assigned_date || null,
        })

        if (success) {
          await logActivity({
            user_id: user.id,
            action: "Asset Updated",
            resource_type: "asset",
            resource_id: initialData.id,
            details: { name: formData.name, type: formData.type },
          })
          toast({ title: "Asset Updated", description: `Asset has been updated successfully.` })
        } else {
          throw new Error("Failed to update asset")
        }
      } else {
        const newAsset = await createAsset({
          name: formData.name || "",
          type: formData.type || "",
          model: formData.model || null,
          serial_number: formData.serial_number || null,
          condition: (formData.condition as "excellent" | "good" | "fair" | "poor") || "excellent",
          location: formData.location || null,
          notes: formData.notes || null,
          status,
          purchase_date: formData.purchase_date || null,
          warranty_expiry: formData.warranty_expiry || null,
          assigned_to: assignedTo,
          assigned_date: formData.assigned_date || null,
        })

        if (newAsset) {
          await logActivity({
            user_id: user.id,
            action: "Asset Created",
            resource_type: "asset",
            resource_id: newAsset.id,
            details: { name: newAsset.name, type: newAsset.type },
          })
          toast({ title: "Asset Created", description: `New asset has been created successfully.` })
        } else {
          throw new Error("Failed to create asset")
        }
      }

      onSuccess?.()
      router.push("/it/assets")
    } catch (error) {
      console.error("[v0] Asset form error:", error)
      toast({
        title: "Error",
        description: `Failed to ${initialData ? "update" : "create"} asset.`,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>{initialData ? "Edit Asset" : "Add New Asset"}</CardTitle>
        <CardDescription>
          {initialData ? "Update the details of this asset." : "Fill in the details to add a new asset to inventory."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="name">Asset Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g., Dell Laptop XPS 13"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="type">Asset Type</Label>
              <Input
                id="type"
                value={formData.type}
                onChange={handleChange}
                placeholder="e.g., Laptop, Monitor, Server"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="model">Model</Label>
              <Input id="model" value={formData.model || ""} onChange={handleChange} placeholder="e.g., XPS 13 9310" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="serial_number">Serial Number</Label>
              <Input
                id="serial_number"
                value={formData.serial_number || ""}
                onChange={handleChange}
                placeholder="e.g., ABC123456789"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="condition">Condition</Label>
              <Select
                value={formData.condition}
                onValueChange={(value) => handleSelectChange("condition", value)}
                required
              >
                <SelectTrigger id="condition">
                  <SelectValue placeholder="Select condition" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="excellent">Excellent</SelectItem>
                  <SelectItem value="good">Good</SelectItem>
                  <SelectItem value="fair">Fair</SelectItem>
                  <SelectItem value="poor">Poor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(value) => handleSelectChange("status", value)} required>
                <SelectTrigger id="status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="assigned">Assigned</SelectItem>
                  <SelectItem value="maintenance">Under Maintenance</SelectItem>
                  <SelectItem value="retired">Retired</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              value={formData.location || ""}
              onChange={handleChange}
              placeholder="e.g., Office A, Server Room"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes || ""}
              onChange={handleChange}
              placeholder="Additional notes about the asset"
              className="min-h-[80px]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="purchase_date">Purchase Date</Label>
              <Input id="purchase_date" type="date" value={formData.purchase_date || ""} onChange={handleChange} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="warranty_expiry">Warranty End Date</Label>
              <Input id="warranty_expiry" type="date" value={formData.warranty_expiry || ""} onChange={handleChange} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="assigned_to_name">Assigned To (Employee)</Label>
              <Input
                id="assigned_to_name"
                value={assignedToName}
                onChange={(e) => setAssignedToName(e.target.value)}
                placeholder="Type a name, or leave blank if unassigned"
              />
              <p className="text-xs text-muted-foreground">
                {initialData?.assigned_user?.name
                  ? `Currently assigned to ${initialData.assigned_user.name}. Type a different name to reassign.`
                  : "If this person isn't in the system yet, typing their name here will add them."}
              </p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="assigned_date">Date Issued</Label>
              <Input id="assigned_date" type="date" value={formData.assigned_date || ""} onChange={handleChange} />
              <p className="text-xs text-muted-foreground">Leave blank if not known.</p>
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> {initialData ? "Saving..." : "Creating..."}
              </>
            ) : initialData ? (
              "Save Changes"
            ) : (
              "Add Asset"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export { AssetForm }
