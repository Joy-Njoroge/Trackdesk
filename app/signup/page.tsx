"use client"
import { SignupForm } from "@/components/auth-forms"
import Link from "next/link"
import { useAuth } from "@/lib/auth"

export default function SignupPage() {
  const { isAuthenticated, isLoading } = useAuth() // Get isAuthenticated from useAuth

  // Redirect if already authenticated
  if (!isLoading && isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-12 dark:bg-gray-950">
        <p>Loading...</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-12 dark:bg-gray-950">
      <div className="mx-auto w-full max-w-md space-y-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Join TrackDesk</h1>
        <p className="text-gray-600 dark:text-gray-400">Create your account to get started.</p>
        <SignupForm />
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
            Login
          </Link>
        </p>
      </div>
    </div>
  )
}
