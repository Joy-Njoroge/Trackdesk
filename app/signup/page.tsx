"use client"
import { SignupForm } from "@/components/auth-forms"
import Link from "next/link"
import { useAuth } from "@/lib/auth"

export default function SignupPage() {
  const { isAuthenticated, isLoading } = useAuth() // Get isAuthenticated from useAuth

  // Redirect if already authenticated
  if (!isLoading && isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-purple-950 px-4 py-12">
        <p className="text-white">Loading...</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-purple-950 px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-white">Join TrackDesk</h1>
        <p className="text-gray-300">Create your account to get started.</p>
        <SignupForm />
        <p className="text-sm text-gray-300">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-blue-400 hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  )
}
