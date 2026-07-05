"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/components/ui/password-input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { useAuth } from "@/lib/auth"
import { toast } from "@/hooks/use-toast"

export function LoginForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(false)
  const [loading, setLoading] = useState(false)
  const { login, user, isITAdmin, isITTechnician, isEmployee, isLoading: authLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    const rememberedEmail = localStorage.getItem("trackdesk_remembered_email")
    if (rememberedEmail) {
      setEmail(rememberedEmail)
      setRememberMe(true)
    }
  }, [])

  useEffect(() => {
    if (user && !authLoading) {
      console.log("[v0] User profile loaded, redirecting based on role:", user.role)

      if (isITAdmin || isITTechnician) {
        console.log("[v0] Redirecting IT staff to /it dashboard")
        router.push("/it")
      } else if (isEmployee) {
        console.log("[v0] Redirecting employee to /employee dashboard")
        router.push("/employee")
      }
    }
  }, [user, authLoading, isITAdmin, isITTechnician, isEmployee, router])

  // Signing in only starts the profile fetch (handled elsewhere in AuthProvider) --
  // this button's spinner has no way to know if that hangs or silently fails. Without
  // this guard, a blocked/slow request (e.g. a browser extension interfering, per an
  // incident where McAfee WebAdvisor hung the request) leaves the button spinning
  // forever with no feedback. If the redirect above hasn't happened in time, give up
  // and let the user retry instead of hanging silently.
  useEffect(() => {
    if (!loading) return
    const timeoutId = setTimeout(() => {
      setLoading(false)
      toast({
        title: "Login is taking too long",
        description:
          "We signed you in but couldn't load your profile in time. Check your connection (or a browser extension blocking requests) and try again.",
        variant: "destructive",
      })
    }, 15000)
    return () => clearTimeout(timeoutId)
  }, [loading])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const trimmedEmail = email.trim()
    const trimmedPassword = password.trim()

    console.log("[v0] Attempting login for:", trimmedEmail)
    const { success, message } = await login(trimmedEmail, trimmedPassword)

    if (success) {
      console.log("[v0] Login successful, waiting for auth state update...")
      if (rememberMe) {
        localStorage.setItem("trackdesk_remembered_email", trimmedEmail)
      } else {
        localStorage.removeItem("trackdesk_remembered_email")
      }

      toast({
        title: "Login Successful",
        description: "Redirecting to your dashboard...",
      })
    } else {
      console.log("[v0] Login failed:", message)
      setLoading(false)
      toast({
        title: "Login Failed",
        description: message || "Invalid email or password.",
        variant: "destructive",
      })
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl">Login</CardTitle>
        <CardDescription>Enter your email and password to access your account.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="m@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <PasswordInput
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="remember-me"
              checked={rememberMe}
              onCheckedChange={(checked) => setRememberMe(checked as boolean)}
            />
            <Label htmlFor="remember-me" className="text-sm font-normal">
              Remember me
            </Label>
          </div>
          <Button type="submit" className="w-full" disabled={loading || authLoading}>
            {loading || authLoading ? "Logging in..." : "Login"}
          </Button>
          <Link href="/forgot-password" className="block text-center text-sm font-medium text-blue-600 hover:underline">
            Forgot your password?
          </Link>
        </form>
      </CardContent>
    </Card>
  )
}

export function SignupForm() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [department, setDepartment] = useState("")
  const [loading, setLoading] = useState(false)
  const { signup } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const trimmedEmail = email.trim()
    const trimmedPassword = password.trim()
    const trimmedConfirmPassword = confirmPassword.trim()

    const { success, message } = await signup({
      name,
      email: trimmedEmail,
      password: trimmedPassword,
      confirmPassword: trimmedConfirmPassword,
      department,
    })
    setLoading(false)

    if (success) {
      toast({
        title: "Signup Successful",
        description: message || "Your account has been created. Please check your email to verify your account.",
      })
      router.push("/login")
    } else {
      toast({
        title: "Signup Failed",
        description: message || "Something went wrong. Please try again.",
        variant: "destructive",
      })
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl">Sign Up</CardTitle>
        <CardDescription>Create your account to get started.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="m@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <PasswordInput
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirm-password">Confirm Password</Label>
            <PasswordInput
              id="confirm-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="department">Department</Label>
            <Input
              id="department"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing up..." : "Sign Up"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { requestPasswordReset } = useAuth()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const { success, message } = await requestPasswordReset(email.trim())
    setLoading(false)

    // Always show the same success state regardless of whether the email
    // matches an account -- confirming/denying account existence here would
    // let anyone enumerate registered emails.
    if (success) {
      setSent(true)
    } else {
      toast({ title: "Error", description: message || "Something went wrong. Please try again.", variant: "destructive" })
    }
  }

  if (sent) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl">Check your email</CardTitle>
          <CardDescription>
            If an account exists for {email}, we've sent a link to reset your password.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl">Forgot Password</CardTitle>
        <CardDescription>Enter your email and we'll send you a link to reset your password.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="m@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Sending..." : "Send Reset Link"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export function ResetPasswordForm() {
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const { updatePassword } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (password !== confirmPassword) {
      toast({ title: "Error", description: "Passwords do not match.", variant: "destructive" })
      return
    }
    if (password.length < 6) {
      toast({ title: "Error", description: "Password must be at least 6 characters.", variant: "destructive" })
      return
    }

    setLoading(true)
    const { success, message } = await updatePassword(password)
    setLoading(false)

    if (success) {
      toast({ title: "Password Updated", description: "Your password has been reset. Please log in." })
      router.push("/login")
    } else {
      toast({
        title: "Error",
        description: message || "Failed to reset password. The link may have expired.",
        variant: "destructive",
      })
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl">Reset Password</CardTitle>
        <CardDescription>Enter a new password for your account.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="password">New Password</Label>
            <PasswordInput id="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirm-password">Confirm New Password</Label>
            <PasswordInput
              id="confirm-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Updating..." : "Update Password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
