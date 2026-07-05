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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  getAssetRequests,
  updateAssetRequest,
  getAssets,
  updateAsset,
  logActivity,
  createNotification,
  formatRequestNumber,
  type DatabaseAssetRequest,
  type DatabaseAsset,
} from "@/lib/database"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { FileText, Loader2, Check, X } from "lucide-react"
import { toast } from "@/hooks/use-toast"

export default function ITRequestsPage() {
  const { user, isAuthenticated, isITStaff, isLoading } = useAuth()
  const router = useRouter()
  const [requests, setRequests] = useState<DatabaseAssetRequest[]>([])
  const [assets, setAssets] = useState<DatabaseAsset[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState<string>("All")
  const [isUpdating, setIsUpdating] = useState(false)
  const [loading, setLoading] = useState(true)
  const [approvingRequest, setApprovingRequest] = useState<DatabaseAssetRequest | null>(null)
  const [selectedAssetId, setSelectedAssetId] = useState<string>("none")

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isITStaff)) {
      router.replace("/login")
    } else if (!isLoading && isAuthenticated && isITStaff) {
      loadRequests()
    }
  }, [isAuthenticated, isITStaff, isLoading, router])

  const loadRequests = async () => {
    try {
      setLoading(true)
      const [requestData, assetData] = await Promise.all([getAssetRequests(), getAssets()])
      setRequests(requestData)
      setAssets(assetData)
    } catch (error) {
      console.error("[v0] Error loading asset requests:", error)
    } finally {
      setLoading(false)
    }
  }

  if (isLoading || !isAuthenticated || !isITStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading IT requests...</p>
      </div>
    )
  }

  const handleReject = async (requestId: string) => {
    setIsUpdating(true)
    try {
      const targetRequest = requests.find((r) => r.id === requestId)
      const success = await updateAssetRequest(requestId, { status: "rejected", approved_by: user?.id })
      if (!success) throw new Error("Failed to update request")

      await logActivity({
        user_id: user?.id,
        action: "Asset Request Rejected",
        resource_type: "request",
        resource_id: requestId,
        details: { status: "rejected" },
      })

      if (targetRequest && targetRequest.requester_id !== user?.id) {
        await createNotification({
          user_id: targetRequest.requester_id,
          message: `Your request for ${targetRequest.asset_type} has been rejected.`,
          type: "warning",
          category: "request",
          action_url: `/employee/requests`,
        })
      }

      await loadRequests()
      toast({ title: "Request Updated", description: `Request marked as rejected.` })
    } catch (error) {
      console.error("[v0] Error updating request:", error)
      toast({ title: "Error", description: "Failed to update request.", variant: "destructive" })
    } finally {
      setIsUpdating(false)
    }
  }

  const openApproveDialog = (request: DatabaseAssetRequest) => {
    setApprovingRequest(request)
    setSelectedAssetId("none")
  }

  const availableAssetsForRequest = (request: DatabaseAssetRequest) =>
    assets.filter(
      (a) =>
        a.status === "available" &&
        (a.type.toLowerCase().includes(request.asset_type.toLowerCase()) ||
          request.asset_type.toLowerCase().includes(a.type.toLowerCase())),
    )

  const handleApprove = async () => {
    if (!approvingRequest) return
    setIsUpdating(true)
    try {
      const success = await updateAssetRequest(approvingRequest.id, { status: "approved", approved_by: user?.id })
      if (!success) throw new Error("Failed to update request")

      const chosenAsset = selectedAssetId === "none" ? null : assets.find((a) => a.id === selectedAssetId)

      if (chosenAsset) {
        await updateAsset(chosenAsset.id, {
          assigned_to: approvingRequest.requester_id,
          status: "assigned",
          assigned_date: new Date().toISOString().split("T")[0],
        })
      }

      await logActivity({
        user_id: user?.id,
        action: "Asset Request Approved",
        resource_type: "request",
        resource_id: approvingRequest.id,
        details: { status: "approved", assigned_asset: chosenAsset?.name || null },
      })

      if (approvingRequest.requester_id !== user?.id) {
        await createNotification({
          user_id: approvingRequest.requester_id,
          message: chosenAsset
            ? `Your request for ${approvingRequest.asset_type} has been approved and assigned: ${chosenAsset.name} (${chosenAsset.serial_number || "no serial"}).`
            : `Your request for ${approvingRequest.asset_type} has been approved.`,
          type: "success",
          category: "request",
          action_url: `/employee/requests`,
        })
      }

      setApprovingRequest(null)
      await loadRequests()
      toast({
        title: "Request Approved",
        description: chosenAsset ? `Approved and assigned ${chosenAsset.name}.` : "Request approved.",
      })
    } catch (error) {
      console.error("[v0] Error approving request:", error)
      toast({ title: "Error", description: "Failed to approve request.", variant: "destructive" })
    } finally {
      setIsUpdating(false)
    }
  }

  const filteredRequests = requests.filter((request) => {
    const matchesSearch =
      formatRequestNumber(request.request_number).toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.asset_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.justification.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (request.requester?.name && request.requester.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (request.requester?.department && request.requester.department.toLowerCase().includes(searchTerm.toLowerCase()))

    const matchesStatus = filterStatus === "All" || request.status === filterStatus

    return matchesSearch && matchesStatus
  })

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "pending":
        return "secondary"
      case "approved":
        return "default"
      case "rejected":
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
              <FileText className="w-8 h-8 text-blue-600" />
              Asset Requests
            </h1>
            <p className="text-gray-600">Review equipment requests from employees, by department</p>
          </div>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>All Requests</CardTitle>
            <CardDescription>Overview of all asset requests submitted across the organization.</CardDescription>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <Label htmlFor="search">Search Requests</Label>
                <Input
                  id="search"
                  placeholder="Search by requester, department, asset type..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="filterStatus">Status</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger id="filterStatus" className="mt-1">
                    <SelectValue placeholder="Filter by Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span>Loading requests...</span>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Request ID</TableHead>
                    <TableHead>Requester</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Asset Type</TableHead>
                    <TableHead>Justification</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Approver</TableHead>
                    <TableHead>Requested At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRequests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-4 text-muted-foreground">
                        No asset requests found matching your criteria.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredRequests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">{formatRequestNumber(request.request_number)}</TableCell>
                        <TableCell className="font-medium">{request.requester?.name || "N/A"}</TableCell>
                        <TableCell>{request.requester?.department || "N/A"}</TableCell>
                        <TableCell>{request.asset_type}</TableCell>
                        <TableCell className="max-w-[240px] truncate">{request.justification}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(request.status)}>
                            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>{request.approver?.name || "N/A"}</TableCell>
                        <TableCell>{new Date(request.created_at).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">
                          {request.status === "pending" ? (
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isUpdating}
                                onClick={() => openApproveDialog(request)}
                              >
                                <Check className="w-3.5 h-3.5 mr-1 text-green-600" />
                                Approve
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isUpdating}
                                onClick={() => handleReject(request.id)}
                              >
                                <X className="w-3.5 h-3.5 mr-1 text-red-600" />
                                Reject
                              </Button>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">No action needed</span>
                          )}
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

      <Dialog open={!!approvingRequest} onOpenChange={(open) => !open && setApprovingRequest(null)}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>Approve Request</DialogTitle>
            <DialogDescription>
              {approvingRequest && `${approvingRequest.requester?.name || "Requester"} requested: ${approvingRequest.asset_type}`}
            </DialogDescription>
          </DialogHeader>
          {approvingRequest && (
            <div className="grid gap-3 py-2">
              <Label htmlFor="asset-select">Assign an available asset (optional)</Label>
              <Select value={selectedAssetId} onValueChange={setSelectedAssetId}>
                <SelectTrigger id="asset-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Approve without assigning</SelectItem>
                  {availableAssetsForRequest(approvingRequest).map((asset) => (
                    <SelectItem key={asset.id} value={asset.id}>
                      {asset.name} {asset.serial_number ? `(${asset.serial_number})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {availableAssetsForRequest(approvingRequest).length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No available assets currently match "{approvingRequest.asset_type}". You can still approve and
                  assign one manually later from the Assets page.
                </p>
              )}
            </div>
          )}
          <DialogFooter>
            <Button onClick={handleApprove} disabled={isUpdating}>
              {isUpdating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Confirm Approval
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
