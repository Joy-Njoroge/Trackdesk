"use client"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getAssetsAssignedToUser, type DatabaseAsset } from "@/lib/database"
import { useAuth } from "@/lib/auth"
import { useRealtimeAssets } from "@/lib/realtime"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Package, Search, Loader2 } from "lucide-react"

export default function EmployeeAssetsPage() {
  const { user, isAuthenticated, isEmployee, isLoading } = useAuth()
  const router = useRouter()
  const { assets: liveAssetEvents } = useRealtimeAssets()
  const [assets, setAssets] = useState<DatabaseAsset[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isEmployee)) {
      router.replace("/login")
    } else if (user) {
      loadUserAssets()
    }
    // liveAssetEvents.length changing means some asset changed somewhere in the
    // system (assignment isn't filtered server-side) -- re-fetch our own
    // assigned list rather than trying to merge/filter the event locally.
  }, [isAuthenticated, isEmployee, isLoading, router, user, liveAssetEvents.length])

  const loadUserAssets = async () => {
    if (!user) return

    try {
      setLoading(true)
      const userAssets = await getAssetsAssignedToUser(user.id)
      setAssets(userAssets)
    } catch (error) {
      console.error("[v0] Error loading user assets:", error)
    } finally {
      setLoading(false)
    }
  }

  if (isLoading || !isAuthenticated || !isEmployee || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <p>Loading your assets...</p>
        </div>
      </div>
    )
  }

  const filteredAssets = assets.filter(
    (asset) =>
      asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (asset.serial_number && asset.serial_number.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (asset.location && asset.location.toLowerCase().includes(searchTerm.toLowerCase())),
  )

  const getConditionBadgeVariant = (condition: DatabaseAsset["condition"]) => {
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
        return "secondary"
    }
  }

  const getStatusBadgeVariant = (status: DatabaseAsset["status"]) => {
    switch (status) {
      case "available":
        return "default"
      case "assigned":
        return "secondary"
      case "maintenance":
        return "outline"
      case "retired":
        return "destructive"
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
              <Package className="w-8 h-8 text-blue-600" />
              My Assigned Assets
            </h1>
            <p className="text-gray-600">View assets currently assigned to you.</p>
          </div>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>Your Assets</CardTitle>
            <CardDescription>Details of assets assigned to your employee ID.</CardDescription>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Label htmlFor="search">Search My Assets</Label>
                <div className="relative mt-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="search"
                    placeholder="Search by name, type, serial, or location..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span>Loading assets...</span>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Asset Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>Serial Number</TableHead>
                    <TableHead>Condition</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Location</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAssets.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-4 text-muted-foreground">
                        No assets currently assigned to you.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAssets.map((asset) => (
                      <TableRow key={asset.id}>
                        <TableCell className="font-medium">{asset.name}</TableCell>
                        <TableCell>{asset.type}</TableCell>
                        <TableCell>{asset.model || "N/A"}</TableCell>
                        <TableCell>{asset.serial_number || "N/A"}</TableCell>
                        <TableCell>
                          <Badge variant={getConditionBadgeVariant(asset.condition)}>
                            {asset.condition.charAt(0).toUpperCase() + asset.condition.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(asset.status)}>
                            {asset.status.charAt(0).toUpperCase() + asset.status.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>{asset.location || "N/A"}</TableCell>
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
