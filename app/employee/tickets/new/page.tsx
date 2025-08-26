"use client"

import { MainNav } from "@/components/main-nav"
import EmployeeTicketForm from "@/components/employee-ticket-form" // Corrected import
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Ticket } from "lucide-react"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

export default function EmployeeNewTicketPage() {
  const { isAuthenticated, isEmployee, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isEmployee)) {
      router.replace("/login")
    }
  }, [isAuthenticated, isEmployee, isLoading, router])

  if (isLoading || !isAuthenticated || !isEmployee) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading ticket submission form...</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col w-full min-h-screen bg-gray-50">
      <MainNav />
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
        <div className="flex items-center">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
            <Ticket className="w-8 h-8 text-blue-600" />
            Submit New Ticket
          </h1>
        </div>
        <Card className="w-full max-w-2xl mx-auto shadow-lg">
          <CardHeader>
            <CardTitle>Report an Issue</CardTitle>
            <CardDescription>Fill out the form below to submit a new IT support ticket.</CardDescription>
          </CardHeader>
          <CardContent>
            <EmployeeTicketForm />
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
