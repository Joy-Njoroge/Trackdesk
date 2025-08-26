import { LoginForm } from "@/components/auth-forms"
import Link from "next/link"

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-12 dark:bg-gray-950">
      <div className="mx-auto w-full max-w-md space-y-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Welcome Back!</h1>
        <p className="text-gray-600 dark:text-gray-400">Log in to your TrackDesk account.</p>
        <LoginForm />
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  )
}
