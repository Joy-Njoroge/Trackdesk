"use client"

import { MainNav } from "@/components/main-nav"
import AssetForm from "@/components/asset-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { HardDrive } from "lucide-react"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

export default function NewAssetPage() {
  const { isAuthenticated, isITStaff, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isITStaff)) {
      router.replace("/login")
    }
  }, [isAuthenticated, isITStaff, isLoading, router])

  if (isLoading || !isAuthenticated || !isITStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading new asset form...</p>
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
            Add New Asset
          </h1>
        </div>
        <Card className="w-full max-w-2xl mx-auto shadow-lg">
          <CardHeader>
            <CardTitle>Register New IT Asset</CardTitle>
            <CardDescription>Fill out the form below to add a new asset to the inventory.</CardDescription>
          </CardHeader>
          <CardContent>
            <AssetForm />
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
