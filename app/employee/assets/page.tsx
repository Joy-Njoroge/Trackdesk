"use client"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { mockAssets, type Asset } from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Package, Search } from "lucide-react"

export default function EmployeeAssetsPage() {
  const { user, isAuthenticated, isEmployee, isLoading } = useAuth()
  const router = useRouter()
  const [assets, setAssets] = useState<Asset[]>([])
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isEmployee)) {
      router.replace("/login")
    } else if (user) {
      setAssets(mockAssets.filter((asset) => asset.assignedToId === user.id))
    }
  }, [isAuthenticated, isEmployee, isLoading, router, user])

  if (isLoading || !isAuthenticated || !isEmployee || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading your assets...</p>
      </div>
    )
  }

  const filteredAssets = assets.filter(
    (asset) =>
      asset.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.location.toLowerCase().includes(searchTerm.toLowerCase()),
  )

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
        return "secondary"
    }
  }

  const getStatusBadgeVariant = (status: Asset["status"]) => {
    if (!status) return "secondary" // Handle undefined status
    switch (status) {
      case "Available":
        return "default"
      case "In Use":
        return "secondary"
      case "Under Maintenance":
        return "warning"
      case "Retired":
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
                    placeholder="Search by type, serial, or location..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Asset ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Serial Number</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Assigned Date</TableHead>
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
                      <TableCell className="font-medium">{asset.id}</TableCell>
                      <TableCell>{asset.type}</TableCell>
                      <TableCell>{asset.serialNumber}</TableCell>
                      <TableCell>
                        <Badge variant={getConditionBadgeVariant(asset.condition)}>{asset.condition}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(asset.status)}>{asset.status || "Unknown"}</Badge>
                      </TableCell>
                      <TableCell>{asset.location}</TableCell>
                      <TableCell>
                        {asset.assignedDate ? new Date(asset.assignedDate).toLocaleDateString() : "N/A"}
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
