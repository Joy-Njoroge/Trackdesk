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
  mockAssets,
  simulateApiCall,
  mockSystemActivity,
  type Asset,
  type AssetCondition,
  type AssetStatus,
} from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { HardDrive, PlusCircle, Edit, Trash2, Loader2 } from "lucide-react"
import Link from "next/link"
import { toast } from "@/hooks/use-toast"

export default function ITAssetsPage() {
  const { user, isAuthenticated, isITStaff, isLoading } = useAuth()
  const router = useRouter()
  const [assets, setAssets] = useState<Asset[]>(mockAssets)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState<string | "All">("All")
  const [filterStatus, setFilterStatus] = useState<AssetStatus | "All">("All")
  const [filterCondition, setFilterCondition] = useState<AssetCondition | "All">("All")
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isITStaff)) {
      router.replace("/login")
    }
  }, [isAuthenticated, isITStaff, isLoading, router])

  if (isLoading || !isAuthenticated || !isITStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading IT assets...</p>
      </div>
    )
  }

  const handleDeleteAsset = async (assetId: string) => {
    if (!confirm(`Are you sure you want to delete asset ${assetId}? This action cannot be undone.`)) {
      return
    }
    setIsDeleting(true)
    try {
      const index = mockAssets.findIndex((a) => a.id === assetId)
      if (index !== -1) {
        const [deletedAsset] = mockAssets.splice(index, 1)
        setAssets([...mockAssets]) // Update state to reflect deletion

        mockSystemActivity.push({
          id: `ACT${String(mockSystemActivity.length + 1).padStart(3, "0")}`,
          userId: user!.id,
          userName: user!.name,
          action: "Asset Deletion",
          details: `Deleted asset ${deletedAsset.id} (${deletedAsset.type} - ${deletedAsset.serialNumber}).`,
          timestamp: new Date().toISOString(),
          category: "asset",
        })

        await simulateApiCall(null) // Simulate API call for deletion
        toast({ title: "Asset Deleted", description: `Asset ${assetId} has been successfully deleted.` })
      } else {
        toast({ title: "Error", description: "Asset not found.", variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete asset.", variant: "destructive" })
    } finally {
      setIsDeleting(false)
    }
  }

  const allAssetTypes = Array.from(new Set(mockAssets.map((asset) => asset.type)))

  const filteredAssets = assets.filter((asset) => {
    const matchesSearch =
      asset.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.assignedTo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.location.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesType = filterType === "All" || asset.type === filterType
    const matchesStatus = filterStatus === "All" || asset.status === filterStatus
    const matchesCondition = filterCondition === "All" || asset.condition === filterCondition

    return matchesSearch && matchesType && matchesStatus && matchesCondition
  })

  const getConditionBadgeVariant = (condition: Asset["condition"]) => {
    switch (condition) {
      case "New":
        return "default"
      case "Good":
        return "secondary"
      case "Fair":
        return "outline"
      case "Poor":
        return "destructive"
      case "Damaged":
        return "destructive"
      default:
        return "outline"
    }
  }

  const getStatusBadgeVariant = (status: Asset["status"]) => {
    if (!status) return "outline" // Handle undefined status
    switch (status) {
      case "In Use":
        return "default"
      case "Available":
        return "secondary"
      case "Under Maintenance":
        return "warning"
      case "Retired":
        return "destructive"
      default:
        return "outline"
    }
  }

  return (
    <div className="flex flex-col w-full min-h-screen bg-gray-50">
      <MainNav />
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
              <HardDrive className="w-8 h-8 text-blue-600" />
              IT Asset Management
            </h1>
            <p className="text-gray-600">Manage and track all IT assets within the organization</p>
          </div>
          <Link href="/it/assets/new">
            <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
              <PlusCircle className="w-4 h-4 mr-2" />
              Add New Asset
            </Button>
          </Link>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>All Assets</CardTitle>
            <CardDescription>Overview of all registered IT assets in the system.</CardDescription>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
              <div>
                <Label htmlFor="search">Search Assets</Label>
                <Input
                  id="search"
                  placeholder="Search by type, serial number, assigned to..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="filterType">Asset Type</Label>
                <Select value={filterType} onValueChange={(value) => setFilterType(value)}>
                  <SelectTrigger id="filterType" className="mt-1">
                    <SelectValue placeholder="Filter by Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Types</SelectItem>
                    {allAssetTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="filterStatus">Status</Label>
                <Select value={filterStatus} onValueChange={(value: AssetStatus | "All") => setFilterStatus(value)}>
                  <SelectTrigger id="filterStatus" className="mt-1">
                    <SelectValue placeholder="Filter by Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Statuses</SelectItem>
                    <SelectItem value="In Use">In Use</SelectItem>
                    <SelectItem value="Available">Available</SelectItem>
                    <SelectItem value="Under Maintenance">Under Maintenance</SelectItem>
                    <SelectItem value="Retired">Retired</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="filterCondition">Condition</Label>
                <Select
                  value={filterCondition}
                  onValueChange={(value: AssetCondition | "All") => setFilterCondition(value)}
                >
                  <SelectTrigger id="filterCondition" className="mt-1">
                    <SelectValue placeholder="Filter by Condition" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Conditions</SelectItem>
                    <SelectItem value="New">New</SelectItem>
                    <SelectItem value="Good">Good</SelectItem>
                    <SelectItem value="Fair">Fair</SelectItem>
                    <SelectItem value="Poor">Poor</SelectItem>
                    <SelectItem value="Damaged">Damaged</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Serial Number</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Purchase Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAssets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-4 text-muted-foreground">
                      No assets found matching your criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAssets.map((asset) => (
                    <TableRow key={asset.id}>
                      <TableCell className="font-medium">{asset.id}</TableCell>
                      <TableCell>{asset.type}</TableCell>
                      <TableCell>{asset.serialNumber}</TableCell>
                      <TableCell>
                        <Badge variant={getConditionBadgeVariant(asset.condition)}>{asset.condition}</Badge>
                      </TableCell>
                      <TableCell>{asset.location}</TableCell>
                      <TableCell>{asset.assignedTo || "N/A"}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(asset.status)}>{asset.status || "Unknown"}</Badge>
                      </TableCell>
                      <TableCell>
                        {asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString() : "N/A"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Link href={`/it/assets/${asset.id}`}>
                            <Button variant="outline" size="sm">
                              <Edit className="w-3.5 h-3.5" />
                            </Button>
                          </Link>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteAsset(asset.id)}
                            disabled={isDeleting}
                          >
                            {isDeleting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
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
