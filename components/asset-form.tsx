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
  type Asset,
  type AssetCondition,
  type AssetStatus,
  mockAssets,
  mockUsers,
  simulateApiCall,
  mockSystemActivity,
} from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { Loader2 } from "lucide-react"

interface AssetFormProps {
  initialData?: Asset | null
  onSuccess?: () => void
}

export default function AssetForm({ initialData = null, onSuccess }: AssetFormProps) {
  const { user, isAuthenticated, isITStaff, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [formData, setFormData] = useState<Partial<Asset>>(
    initialData || {
      type: "",
      serialNumber: "",
      condition: "New",
      location: "",
      description: "",
      status: "Available",
      purchaseDate: "",
      cost: undefined,
      warrantyEndDate: "",
      assignedToId: "", // Updated default value to be a non-empty string
    },
  )
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isITStaff)) {
      router.replace("/login")
    }
  }, [isAuthenticated, isITStaff, authLoading, router])

  useEffect(() => {
    if (initialData) {
      setFormData({
        ...initialData,
        purchaseDate: initialData.purchaseDate ? new Date(initialData.purchaseDate).toISOString().split("T")[0] : "",
        warrantyEndDate: initialData.warrantyEndDate
          ? new Date(initialData.warrantyEndDate).toISOString().split("T")[0]
          : "",
        assignedToId: initialData.assignedToId || "", // Updated to be a non-empty string
      })
    }
  }, [initialData])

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

  const handleSelectChange = (id: keyof Asset, value: string) => {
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

    const newAsset: Asset = {
      id: initialData?.id || `ASSET${String(mockAssets.length + 1).padStart(3, "0")}`,
      type: formData.type || "",
      serialNumber: formData.serialNumber || "",
      condition: (formData.condition || "New") as AssetCondition,
      location: formData.location || "",
      description: formData.description || "",
      status: (formData.status || "Available") as AssetStatus,
      purchaseDate: formData.purchaseDate || "",
      cost: formData.cost ? Number.parseFloat(formData.cost as any) : undefined,
      warrantyEndDate: formData.warrantyEndDate || "",
      assignedTo: formData.assignedTo || undefined,
      assignedToId: formData.assignedToId || "", // Updated to be a non-empty string
      assignedDate: formData.assignedDate || undefined,
      createdBy: initialData?.createdBy || user.name,
      createdAt: initialData?.createdAt || new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    }

    try {
      if (initialData) {
        // Update existing asset
        const index = mockAssets.findIndex((a) => a.id === initialData.id)
        if (index !== -1) {
          mockAssets[index] = newAsset
        }
        mockSystemActivity.push({
          id: `ACT${String(mockSystemActivity.length + 1).padStart(3, "0")}`,
          userId: user.id,
          userName: user.name,
          action: "Asset Update",
          details: `Updated asset ${newAsset.id} (${newAsset.type} - ${newAsset.serialNumber}).`,
          timestamp: new Date().toISOString(),
          category: "asset",
        })
        toast({ title: "Asset Updated", description: `Asset ${newAsset.id} has been updated.` })
      } else {
        // Add new asset
        mockAssets.push(newAsset)
        mockSystemActivity.push({
          id: `ACT${String(mockSystemActivity.length + 1).padStart(3, "0")}`,
          userId: user.id,
          userName: user.name,
          action: "Asset Creation",
          details: `Created new asset ${newAsset.id} (${newAsset.type} - ${newAsset.serialNumber}).`,
          timestamp: new Date().toISOString(),
          category: "asset",
        })
        toast({ title: "Asset Created", description: `New asset ${newAsset.id} has been added.` })
      }
      await simulateApiCall(newAsset)
      onSuccess?.()
      router.push("/it/assets")
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${initialData ? "update" : "create"} asset.`,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const availableUsers = mockUsers.filter((u) => u.status === "active" && u.role === "employee")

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
              <Label htmlFor="type">Asset Type</Label>
              <Input
                id="type"
                value={formData.type}
                onChange={handleChange}
                placeholder="e.g., Laptop, Monitor, Server"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="serialNumber">Serial Number</Label>
              <Input id="serialNumber" value={formData.serialNumber} onChange={handleChange} required />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="condition">Condition</Label>
              <Select
                value={formData.condition}
                onValueChange={(value: AssetCondition) => handleSelectChange("condition", value)}
                required
              >
                <SelectTrigger id="condition">
                  <SelectValue placeholder="Select condition" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="New">New</SelectItem>
                  <SelectItem value="Good">Good</SelectItem>
                  <SelectItem value="Fair">Fair</SelectItem>
                  <SelectItem value="Poor">Poor</SelectItem>
                  <SelectItem value="Damaged">Damaged</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value: AssetStatus) => handleSelectChange("status", value)}
                required
              >
                <SelectTrigger id="status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="In Use">In Use</SelectItem>
                  <SelectItem value="Available">Available</SelectItem>
                  <SelectItem value="Under Maintenance">Under Maintenance</SelectItem>
                  <SelectItem value="Retired">Retired</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="e.g., Office A, Server Room"
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Detailed description of the asset"
              className="min-h-[80px]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="purchaseDate">Purchase Date</Label>
              <Input id="purchaseDate" type="date" value={formData.purchaseDate} onChange={handleChange} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="cost">Cost ($)</Label>
              <Input
                id="cost"
                type="number"
                value={formData.cost}
                onChange={handleChange}
                placeholder="e.g., 1200.00"
                step="0.01"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="warrantyEndDate">Warranty End Date</Label>
              <Input id="warrantyEndDate" type="date" value={formData.warrantyEndDate} onChange={handleChange} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="assignedToId">Assigned To (Employee)</Label>
              <Select
                value={formData.assignedToId || "Unassigned"} // Updated to be a non-empty string
                onValueChange={(value) => {
                  const assignedUser = mockUsers.find((u) => u.id === value)
                  setFormData((prev) => ({
                    ...prev,
                    assignedToId: assignedUser?.id,
                    assignedTo: assignedUser?.name,
                    assignedDate: assignedUser ? new Date().toISOString() : undefined,
                  }))
                }}
              >
                <SelectTrigger id="assignedToId">
                  <SelectValue placeholder="Select employee (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unassigned">Unassigned</SelectItem>
                  {availableUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name} ({user.department})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
