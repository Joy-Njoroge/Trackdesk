import { Loader2 } from "lucide-react"

export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
      <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
      <p className="ml-4 text-lg text-gray-700">Loading IT assets...</p>
    </div>
  )
}
