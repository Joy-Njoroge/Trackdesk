"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { useAuth } from "@/lib/auth"
import { MainNav } from "@/components/main-nav"
import { Card, CardDescription, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Loader2, LayoutDashboard, HardDrive, Ticket, FileText, Users } from "lucide-react"
import Link from "next/link"

export default function HomePage() {
  const { user, isAuthenticated, isLoading, isITAdmin, isITTechnician, isEmployee } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login")
    } else if (!isLoading && isAuthenticated) {
      // Redirect authenticated users to their respective dashboards
      if (isITAdmin || isITTechnician) {
        router.replace("/it")
      } else if (isEmployee) {
        router.replace("/employee")
      }
    }
  }, [isAuthenticated, isLoading, isITAdmin, isITTechnician, isEmployee, router])

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
        <p className="ml-4 text-lg text-gray-700">Loading application...</p>
      </div>
    )
  }

  // This part should ideally not be reached if the redirects work,
  // but as a fallback or for initial unauthenticated view.
  return (
    <div className="flex flex-col w-full min-h-screen bg-gray-50">
      <MainNav />
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
        <div className="flex flex-col items-center justify-center text-center py-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">Welcome to TrackDesk!</h1>
          <p className="text-lg text-gray-600 mb-8 max-w-2xl">
            Your comprehensive IT Asset, Ticket, and User Management System. Please log in or sign up to continue.
          </p>
          <div className="flex gap-4">
            <Link href="/login">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700">
                Login
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="lg" variant="outline">
                Sign Up
              </Button>
            </Link>
          </div>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="flex flex-col items-center p-6 text-center shadow-md">
            <LayoutDashboard className="h-12 w-12 text-blue-500 mb-4" />
            <CardTitle className="mb-2">Intuitive Dashboards</CardTitle>
            <CardDescription>
              Get a quick overview of your IT operations with customizable dashboards for both IT staff and employees.
            </CardDescription>
          </Card>
          <Card className="flex flex-col items-center p-6 text-center shadow-md">
            <Ticket className="h-12 w-12 text-green-500 mb-4" />
            <CardTitle className="mb-2">Efficient Ticket Management</CardTitle>
            <CardDescription>
              Streamline support requests, track progress, and resolve issues faster with a robust ticketing system.
            </CardDescription>
          </Card>
          <Card className="flex flex-col items-center p-6 text-center shadow-md">
            <HardDrive className="h-12 w-12 text-purple-500 mb-4" />
            <CardTitle className="mb-2">Comprehensive Asset Tracking</CardTitle>
            <CardDescription>
              Keep a detailed inventory of all your IT assets, their status, assignments, and maintenance history.
            </CardDescription>
          </Card>
          <Card className="flex flex-col items-center p-6 text-center shadow-md">
            <Users className="h-12 w-12 text-red-500 mb-4" />
            <CardTitle className="mb-2">User & Role Management</CardTitle>
            <CardDescription>
              Manage user accounts, assign roles, and control access permissions with ease for a secure environment.
            </CardDescription>
          </Card>
          <Card className="flex flex-col items-center p-6 text-center shadow-md">
            <FileText className="h-12 w-12 text-yellow-500 mb-4" />
            <CardTitle className="mb-2">Asset Request Workflow</CardTitle>
            <CardDescription>
              Simplify the process of requesting new IT equipment and track the approval and fulfillment stages.
            </CardDescription>
          </Card>
          <Card className="flex flex-col items-center p-6 text-center shadow-md">
            <img
              src="/placeholder.svg?height=48&width=48&text=Secure"
              alt="Security Icon"
              className="h-12 w-12 text-gray-500 mb-4"
            />
            <CardTitle className="mb-2">Secure & Reliable</CardTitle>
            <CardDescription>
              Built with security in mind, ensuring your sensitive IT data is protected and accessible when needed.
            </CardDescription>
          </Card>
        </section>
      </main>
    </div>
  )
}
