"use client"

import { MainNav } from "@/components/main-nav"
import AssetEditForm from "@/components/asset-edit-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { HardDrive } from "lucide-react"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { getAssetById, type Asset } from "@/lib/data"
import { toast } from "@/hooks/use-toast"

export default function EditAssetPage({ params }: { params: { id: string } }) {
  const { id } = params
  const { isAuthenticated, isITStaff, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [asset, setAsset] = useState<Asset | null>(null)
  const [loadingAsset, setLoadingAsset] = useState(true)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isITStaff)) {
      router.replace("/login")
    } else if (!authLoading && isAuthenticated && isITStaff) {
      const foundAsset = getAssetById(id)
      if (foundAsset) {
        setAsset(foundAsset)
      } else {
        toast({
          title: "Asset Not Found",
          description: `Asset with ID ${id} does not exist.`,
          variant: "destructive",
        })
        router.replace("/it/assets")
      }
      setLoadingAsset(false)
    }
  }, [isAuthenticated, isITStaff, authLoading, router, id])

  if (authLoading || loadingAsset || !isAuthenticated || !isITStaff || !asset) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading asset details...</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col w-full min-h-screen bg-gray-50">
      <MainNav />
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
        <div className="flex items-center">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
            <HardDrive className="w-8 h-8 text-blue-600" />
            Edit Asset: {asset.serialNumber}
          </h1>
        </div>
        <Card className="w-full max-w-2xl mx-auto shadow-lg">
          <CardHeader>
            <CardTitle>Update IT Asset Information</CardTitle>
            <CardDescription>Modify the details of the asset below.</CardDescription>
          </CardHeader>
          <CardContent>
            <AssetEditForm asset={asset} />
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
