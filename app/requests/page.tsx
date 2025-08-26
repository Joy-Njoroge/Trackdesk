"use client"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { mockAssetRequests, type AssetRequest } from "@/lib/data"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { FileText, PlusCircle } from "lucide-react"
import Link from "next/link"

export default function EmployeeRequestsPage() {
  const { user, isAuthenticated, isEmployee, isLoading } = useAuth()
  const router = useRouter()
  const [requests, setRequests] = useState<AssetRequest[]>([])
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isEmployee)) {
      router.replace("/login")
    } else if (!isLoading && isAuthenticated && user) {
      setRequests(mockAssetRequests.filter((req) => req.requestedById === user.id))
    }
  }, [isAuthenticated, isEmployee, isLoading, router, user])

  if (isLoading || !isAuthenticated || !isEmployee) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading requests...</p>
      </div>
    )
  }

  const filteredRequests = requests.filter(
    (request) =>
      request.assetType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.status.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const getStatusBadgeVariant = (status: AssetRequest["status"]) => {
    switch (status) {
      case "Pending":
        return "secondary"
      case "Approved":
        return "default"
      case "Rejected":
        return "destructive"
      case "Fulfilled":
        return "success" // Assuming 'success' variant exists or using 'default'
      case "Cancelled":
        return "outline"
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
              <FileText className="w-8 h-8 text-blue-600" />
              My Asset Requests
            </h1>
            <p className="text-gray-600">Track the status of your IT asset requests</p>
          </div>
          <Link href="/assets/new">
            <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
              <PlusCircle className="w-4 h-4 mr-2" />
              New Request
            </Button>
          </Link>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>My Requests</CardTitle>
            <CardDescription>Overview of all asset requests you have submitted.</CardDescription>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Label htmlFor="search">Search Requests</Label>
                <Input
                  id="search"
                  placeholder="Search by asset type, reason, or status..."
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
                  <TableHead>Request ID</TableHead>
                  <TableHead>Asset Type</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Urgency</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Request Date</TableHead>
                  <TableHead>Resolution Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-4 text-muted-foreground">
                      No asset requests found matching your criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRequests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">{request.id}</TableCell>
                      <TableCell>{request.assetType}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{request.reason}</TableCell>
                      <TableCell>{request.urgency}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(request.status)}>{request.status}</Badge>
                      </TableCell>
                      <TableCell>{new Date(request.requestDate).toLocaleDateString()}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{request.resolutionNotes || "N/A"}</TableCell>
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
