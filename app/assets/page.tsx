"use client"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getAssetsAssignedToUser, type Asset } from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { HardDrive, PlusCircle } from "lucide-react"
import Link from "next/link"

export default function EmployeeAssetsPage() {
  const { user, isAuthenticated, isEmployee, isLoading } = useAuth()
  const router = useRouter()
  const [assets, setAssets] = useState<Asset[]>([])
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isEmployee)) {
      router.replace("/login")
    } else if (!isLoading && isAuthenticated && user) {
      setAssets(getAssetsAssignedToUser(user.id))
    }
  }, [isAuthenticated, isEmployee, isLoading, router, user])

  if (isLoading || !isAuthenticated || !isEmployee) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading assets...</p>
      </div>
    )
  }

  const filteredAssets = assets.filter(
    (asset) =>
      asset.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.status?.toLowerCase().includes(searchTerm.toLowerCase()),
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
              My Assets
            </h1>
            <p className="text-gray-600">View and manage IT assets assigned to you</p>
          </div>
          <Link href="/assets/new">
            <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
              <PlusCircle className="w-4 h-4 mr-2" />
              Request New Asset
            </Button>
          </Link>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>Assigned Assets</CardTitle>
            <CardDescription>Overview of all IT assets currently assigned to you.</CardDescription>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Label htmlFor="search">Search Assets</Label>
                <Input
                  id="search"
                  placeholder="Search by type, serial number, or description..."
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
                  <TableHead>Type</TableHead>
                  <TableHead>Serial Number</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assigned Date</TableHead>
                  <TableHead>Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAssets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-4 text-muted-foreground">
                      No assets found matching your criteria or assigned to you.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAssets.map((asset) => (
                    <TableRow key={asset.id}>
                      <TableCell className="font-medium">{asset.type}</TableCell>
                      <TableCell>{asset.serialNumber}</TableCell>
                      <TableCell>
                        <Badge variant={getConditionBadgeVariant(asset.condition)}>{asset.condition}</Badge>
                      </TableCell>
                      <TableCell>{asset.location}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(asset.status)}>{asset.status || "Unknown"}</Badge>
                      </TableCell>
                      <TableCell>
                        {asset.assignedDate ? new Date(asset.assignedDate).toLocaleDateString() : "N/A"}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">{asset.description || "N/A"}</TableCell>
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
