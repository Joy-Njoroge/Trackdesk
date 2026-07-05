import { LoginForm } from "@/components/auth-forms"
import Link from "next/link"

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-purple-950 px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-white">Welcome Back!</h1>
        <p className="text-gray-300">Log in to your TrackDesk account.</p>
        <LoginForm />
        <p className="text-sm text-gray-300">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-medium text-blue-400 hover:underline">
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  )
}
