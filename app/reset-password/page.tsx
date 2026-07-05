import { ResetPasswordForm } from "@/components/auth-forms"

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-purple-950 px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-white">Set a New Password</h1>
        <p className="text-gray-300">You followed the link from your email -- choose a new password below.</p>
        <ResetPasswordForm />
      </div>
    </div>
  )
}
