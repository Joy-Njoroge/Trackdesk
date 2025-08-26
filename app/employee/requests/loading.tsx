import { Loader2, FileText } from "lucide-react"

export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
      <div className="flex flex-col items-center gap-4">
        <div className="flex items-center gap-3">
          <FileText className="h-8 w-8 text-blue-600" />
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        </div>
        <p className="text-lg text-gray-700">Loading your requests...</p>
      </div>
    </div>
  )
}
