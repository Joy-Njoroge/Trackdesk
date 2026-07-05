"use client"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog"
import { getBranches, createBranch, updateBranch, deleteBranch, logActivity, type DatabaseBranch } from "@/lib/database"
import { createClient } from "@/lib/supabase/client"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Building2, Loader2, Plus, Pencil, Trash2 } from "lucide-react"
import { toast } from "@/hooks/use-toast"

export default function BranchManagementPage() {
  const { user, isAuthenticated, isITAdmin, isLoading } = useAuth()
  const router = useRouter()
  const [branches, setBranches] = useState<DatabaseBranch[]>([])
  const [counts, setCounts] = useState<Record<string, { assets: number; users: number }>>({})
  const [loadingBranches, setLoadingBranches] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const [isAddOpen, setIsAddOpen] = useState(false)
  const [newBranch, setNewBranch] = useState({ name: "", code: "", address: "" })

  const [editingBranch, setEditingBranch] = useState<DatabaseBranch | null>(null)
  const [editForm, setEditForm] = useState({ name: "", code: "", address: "" })

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isITAdmin)) {
      router.replace("/login")
      return
    }
    if (!isLoading && isAuthenticated && isITAdmin) {
      loadBranches()
    }
  }, [isAuthenticated, isITAdmin, isLoading, router])

  const loadBranches = async () => {
    setLoadingBranches(true)
    const data = await getBranches()
    setBranches(data)

    const supabase = createClient()
    const countsByBranch: Record<string, { assets: number; users: number }> = {}
    await Promise.all(
      data.map(async (branch) => {
        const [{ count: assetCount }, { count: userCount }] = await Promise.all([
          supabase.from("assets").select("*", { count: "exact", head: true }).eq("branch_id", branch.id),
          supabase.from("users").select("*", { count: "exact", head: true }).eq("branch_id", branch.id),
        ])
        countsByBranch[branch.id] = { assets: assetCount || 0, users: userCount || 0 }
      }),
    )
    setCounts(countsByBranch)
    setLoadingBranches(false)
  }

  if (isLoading || loadingBranches || !isAuthenticated || !isITAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        <p>Loading branches...</p>
      </div>
    )
  }

  const handleCreate = async () => {
    if (!newBranch.name.trim() || !newBranch.code.trim()) {
      toast({ title: "Error", description: "Name and code are required.", variant: "destructive" })
      return
    }
    setIsSaving(true)
    try {
      const created = await createBranch({
        name: newBranch.name.trim(),
        code: newBranch.code.trim().toUpperCase(),
        address: newBranch.address.trim() || null,
      })
      if (!created) throw new Error("Failed to create branch")

      await logActivity({
        user_id: user!.id,
        action: "Branch Created",
        resource_type: "branch",
        resource_id: created.id,
        details: { name: created.name, code: created.code },
      })

      toast({ title: "Branch Created", description: `${created.name} has been added.` })
      setIsAddOpen(false)
      setNewBranch({ name: "", code: "", address: "" })
      await loadBranches()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message?.includes("duplicate") ? "A branch with that name or code already exists." : "Failed to create branch.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const openEditDialog = (branch: DatabaseBranch) => {
    setEditingBranch(branch)
    setEditForm({ name: branch.name, code: branch.code, address: branch.address || "" })
  }

  const handleSaveEdit = async () => {
    if (!editingBranch) return
    setIsSaving(true)
    try {
      const success = await updateBranch(editingBranch.id, {
        name: editForm.name.trim(),
        code: editForm.code.trim().toUpperCase(),
        address: editForm.address.trim() || null,
      })
      if (!success) throw new Error("Failed to update branch")

      await logActivity({
        user_id: user!.id,
        action: "Branch Updated",
        resource_type: "branch",
        resource_id: editingBranch.id,
        details: { name: editForm.name },
      })

      toast({ title: "Branch Updated", description: "Changes saved." })
      setEditingBranch(null)
      await loadBranches()
    } catch (error) {
      toast({ title: "Error", description: "Failed to update branch.", variant: "destructive" })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (branch: DatabaseBranch) => {
    const usage = counts[branch.id]
    if (usage && (usage.assets > 0 || usage.users > 0)) {
      toast({
        title: "Can't Delete",
        description: `${branch.name} still has ${usage.assets} asset(s) and ${usage.users} user(s) assigned. Reassign them first.`,
        variant: "destructive",
      })
      return
    }
    if (!window.confirm(`Delete ${branch.name}? This can't be undone.`)) return

    const result = await deleteBranch(branch.id)
    if (!result.success) {
      toast({ title: "Error", description: result.message, variant: "destructive" })
      return
    }

    await logActivity({
      user_id: user!.id,
      action: "Branch Deleted",
      resource_type: "branch",
      resource_id: branch.id,
      details: { name: branch.name },
    })

    toast({ title: "Branch Deleted", description: `${branch.name} has been removed.` })
    await loadBranches()
  }

  return (
    <div className="flex flex-col w-full min-h-screen bg-gray-50">
      <MainNav />
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
              <Building2 className="w-8 h-8 text-blue-600" />
              Branch Management
            </h1>
            <p className="text-gray-600">Manage company branches and locations</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
                <Plus className="w-4 h-4 mr-2" />
                Add Branch
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[420px]">
              <DialogHeader>
                <DialogTitle>Add New Branch</DialogTitle>
                <DialogDescription>Add a new company location.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div>
                  <Label htmlFor="new-name">Name</Label>
                  <Input
                    id="new-name"
                    value={newBranch.name}
                    onChange={(e) => setNewBranch((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Nyeri Branch"
                  />
                </div>
                <div>
                  <Label htmlFor="new-code">Code</Label>
                  <Input
                    id="new-code"
                    value={newBranch.code}
                    onChange={(e) => setNewBranch((prev) => ({ ...prev, code: e.target.value }))}
                    placeholder="e.g. NYR"
                  />
                </div>
                <div>
                  <Label htmlFor="new-address">Address</Label>
                  <Input
                    id="new-address"
                    value={newBranch.address}
                    onChange={(e) => setNewBranch((prev) => ({ ...prev, address: e.target.value }))}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleCreate} disabled={isSaving}>
                  {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Create Branch
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>All Branches</CardTitle>
            <CardDescription>Locations referenced by user and asset assignments.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Assets</TableHead>
                  <TableHead>Users</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {branches.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-4 text-muted-foreground">
                      No branches yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  branches.map((branch) => (
                    <TableRow key={branch.id}>
                      <TableCell className="font-medium">{branch.name}</TableCell>
                      <TableCell>{branch.code}</TableCell>
                      <TableCell>{branch.address || "N/A"}</TableCell>
                      <TableCell>{counts[branch.id]?.assets ?? 0}</TableCell>
                      <TableCell>{counts[branch.id]?.users ?? 0}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => openEditDialog(branch)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleDelete(branch)}>
                            <Trash2 className="w-3.5 h-3.5 text-red-600" />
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

        <Dialog open={!!editingBranch} onOpenChange={(open) => !open && setEditingBranch(null)}>
          <DialogContent className="sm:max-w-[420px]">
            <DialogHeader>
              <DialogTitle>Edit Branch</DialogTitle>
              <DialogDescription>Update this branch's details.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div>
                <Label htmlFor="edit-name">Name</Label>
                <Input id="edit-name" value={editForm.name} onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))} />
              </div>
              <div>
                <Label htmlFor="edit-code">Code</Label>
                <Input id="edit-code" value={editForm.code} onChange={(e) => setEditForm((prev) => ({ ...prev, code: e.target.value }))} />
              </div>
              <div>
                <Label htmlFor="edit-address">Address</Label>
                <Input
                  id="edit-address"
                  value={editForm.address}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, address: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleSaveEdit} disabled={isSaving}>
                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  )
}
