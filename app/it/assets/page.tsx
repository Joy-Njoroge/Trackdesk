"use client"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { HardDrive, PlusCircle, Edit, Trash2, Loader2, MapPin } from "lucide-react"
import Link from "next/link"
import { toast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"

interface Branch {
  id: string
  name: string
  code: string
  address?: string
}

interface Asset {
  id: string
  name: string
  type: string
  model?: string
  brand?: string
  serial_number?: string
  asset_number?: string
  status: "available" | "assigned" | "maintenance" | "retired"
  condition: "excellent" | "good" | "fair" | "poor"
  assigned_to?: string
  branch_id?: string
  location?: string
  purchase_date?: string
  warranty_expiry?: string
  notes?: string
  created_at: string
  updated_at: string
  // Joined data
  assigned_user?: {
    name: string
    email: string
  }
  branch?: {
    name: string
    code: string
  }
}

export default function ITAssetsPage() {
  const { user, isAuthenticated, isITStaff, isLoading } = useAuth()
  const router = useRouter()
  const [assets, setAssets] = useState<Asset[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState<string | "All">("All")
  const [filterStatus, setFilterStatus] = useState<string | "All">("All")
  const [filterCondition, setFilterCondition] = useState<string | "All">("All")
  const [filterBranch, setFilterBranch] = useState<string | "All">("All") // Added branch filter
  const [isDeleting, setIsDeleting] = useState(false)
  const [isLoading2, setIsLoading2] = useState(true)

  const supabase = createClient()

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isITStaff)) {
      router.replace("/login")
    } else if (!isLoading && isAuthenticated && isITStaff) {
      fetchAssets()
      fetchBranches()
    }
  }, [isAuthenticated, isITStaff, isLoading, router])

  const fetchBranches = async () => {
    try {
      const { data, error } = await supabase.from("branches").select("*").order("name")

      if (error) {
        console.error("Error fetching branches:", error)
        toast({ title: "Error", description: "Failed to load branches", variant: "destructive" })
        return
      }

      setBranches(data || [])
    } catch (error) {
      console.error("Error fetching branches:", error)
      toast({ title: "Error", description: "Failed to load branches", variant: "destructive" })
    }
  }

  const fetchAssets = async () => {
    try {
      setIsLoading2(true)
      const { data, error } = await supabase
        .from("assets")
        .select(`
          *,
          assigned_user:users!assets_assigned_to_fkey(name, email),
          branch:branches!assets_branch_id_fkey(name, code)
        `)
        .order("created_at", { ascending: false })

      if (error) {
        console.error("Error fetching assets:", error)
        toast({ title: "Error", description: "Failed to load assets", variant: "destructive" })
        return
      }

      setAssets(data || [])
    } catch (error) {
      console.error("Error fetching assets:", error)
      toast({ title: "Error", description: "Failed to load assets", variant: "destructive" })
    } finally {
      setIsLoading2(false)
    }
  }

  const handleDeleteAsset = async (assetId: string) => {
    if (!confirm(`Are you sure you want to delete this asset? This action cannot be undone.`)) {
      return
    }
    setIsDeleting(true)
    try {
      const { error } = await supabase.from("assets").delete().eq("id", assetId)

      if (error) {
        console.error("Error deleting asset:", error)
        toast({ title: "Error", description: "Failed to delete asset", variant: "destructive" })
        return
      }

      // Remove from local state
      setAssets((prev) => prev.filter((asset) => asset.id !== assetId))
      toast({ title: "Asset Deleted", description: "Asset has been successfully deleted." })

      // Log activity
      await supabase.from("activity_logs").insert({
        user_id: user?.id,
        action: "Asset Deletion",
        resource_type: "asset",
        resource_id: assetId,
        details: { message: `Deleted asset ${assetId}` },
      })
    } catch (error) {
      console.error("Error deleting asset:", error)
      toast({ title: "Error", description: "Failed to delete asset", variant: "destructive" })
    } finally {
      setIsDeleting(false)
    }
  }

  if (isLoading || !isAuthenticated || !isITStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading IT assets...</p>
      </div>
    )
  }

  const allAssetTypes = Array.from(new Set(assets.map((asset) => asset.type)))

  const filteredAssets = assets.filter((asset) => {
    const matchesSearch =
      asset.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.serial_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.assigned_user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.brand?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.model?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesType = filterType === "All" || asset.type === filterType
    const matchesStatus = filterStatus === "All" || asset.status === filterStatus
    const matchesCondition = filterCondition === "All" || asset.condition === filterCondition
    const matchesBranch = filterBranch === "All" || asset.branch_id === filterBranch

    return matchesSearch && matchesType && matchesStatus && matchesCondition && matchesBranch
  })

  const getConditionBadgeVariant = (condition: string) => {
    switch (condition) {
      case "excellent":
        return "default"
      case "good":
        return "secondary"
      case "fair":
        return "outline"
      case "poor":
        return "destructive"
      default:
        return "outline"
    }
  }

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "assigned":
        return "default"
      case "available":
        return "secondary"
      case "maintenance":
        return "warning"
      case "retired":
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
            <p className="text-gray-600">Manage and track all IT assets across all branches</p>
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
            <CardDescription>Overview of all registered IT assets across all branches.</CardDescription>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mt-4">
              <div>
                <Label htmlFor="search">Search Assets</Label>
                <Input
                  id="search"
                  placeholder="Search by type, serial, brand, assigned to..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="filterBranch">Branch/Location</Label>
                <Select value={filterBranch} onValueChange={(value) => setFilterBranch(value)}>
                  <SelectTrigger id="filterBranch" className="mt-1">
                    <SelectValue placeholder="Filter by Branch" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Branches</SelectItem>
                    {branches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3 h-3" />
                          {branch.code === "HQ" ? "HQ" : branch.name.replace(/\s+Branch$/i, "").toUpperCase()}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                <Select value={filterStatus} onValueChange={(value) => setFilterStatus(value)}>
                  <SelectTrigger id="filterStatus" className="mt-1">
                    <SelectValue placeholder="Filter by Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Statuses</SelectItem>
                    <SelectItem value="assigned">Assigned</SelectItem>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="retired">Retired</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="filterCondition">Condition</Label>
                <Select value={filterCondition} onValueChange={(value) => setFilterCondition(value)}>
                  <SelectTrigger id="filterCondition" className="mt-1">
                    <SelectValue placeholder="Filter by Condition" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Conditions</SelectItem>
                    <SelectItem value="excellent">Excellent</SelectItem>
                    <SelectItem value="good">Good</SelectItem>
                    <SelectItem value="fair">Fair</SelectItem>
                    <SelectItem value="poor">Poor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading2 ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                Loading assets...
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Asset #</TableHead>
                    <TableHead>Name/Type</TableHead>
                    <TableHead>Brand/Model</TableHead>
                    <TableHead>Serial Number</TableHead>
                    <TableHead>Branch</TableHead>
                    <TableHead>Condition</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Status</TableHead>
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
                    filteredAssets.map((asset, index) => (
                      <TableRow key={asset.id}>
                        <TableCell className="font-medium">{asset.asset_number || index + 1}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{asset.name}</div>
                            <div className="text-sm text-muted-foreground">{asset.type}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{asset.brand || "N/A"}</div>
                            <div className="text-sm text-muted-foreground">{asset.model || "N/A"}</div>
                          </div>
                        </TableCell>
                        <TableCell>{asset.serial_number || "N/A"}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-muted-foreground" />
                            <span>{asset.branch?.name || "Unknown"}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getConditionBadgeVariant(asset.condition)}>
                            {asset.condition?.charAt(0).toUpperCase() + asset.condition?.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>{asset.assigned_user?.name || "N/A"}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(asset.status)}>
                            {asset.status?.charAt(0).toUpperCase() + asset.status?.slice(1)}
                          </Badge>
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
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
