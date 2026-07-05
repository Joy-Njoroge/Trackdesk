import { ForgotPasswordForm } from "@/components/auth-forms"
import Link from "next/link"

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-purple-950 px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-white">Reset Your Password</h1>
        <p className="text-gray-300">We'll email you a link to get back into your account.</p>
        <ForgotPasswordForm />
        <p className="text-sm text-gray-300">
          Remembered it after all?{" "}
          <Link href="/login" className="font-medium text-blue-400 hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  )
}
