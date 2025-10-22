"use client"

import React, { createContext, useContext, useState, useEffect, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import type { User } from "@supabase/supabase-js"

interface TrackDeskUser {
  id: string
  email: string
  name: string
  role: "employee" | "it_technician" | "it_admin"
  status: "active" | "inactive" | "suspended"
  department: string | null
  employee_id: string | null
  avatar: string | null
  created_at: string
  last_login: string | null
  updated_at: string
}

interface AuthContextType {
  user: TrackDeskUser | null
  supabaseUser: User | null
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>
  signup: (userData: {
    name: string
    email: string
    password: string
    confirmPassword: string
    department: string
    role: "employee" | "it_technician" | "it_admin"
  }) => Promise<{ success: boolean; message?: string }>
  logout: () => Promise<void>
  isAuthenticated: boolean
  isLoading: boolean
  isITStaff: boolean
  isITAdmin: boolean
  isITTechnician: boolean
  isEmployee: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<TrackDeskUser | null>(null)
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  const fetchUserProfile = async (userId: string): Promise<TrackDeskUser | null> => {
    try {
      const { data, error } = await supabase.from("users").select("*").eq("id", userId).single()

      if (error) {
        console.error("Error fetching user profile:", error)
        return null
      }

      return data
    } catch (error) {
      console.error("Error fetching user profile:", error)
      return null
    }
  }

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (session?.user) {
          setSupabaseUser(session.user)
          const profile = await fetchUserProfile(session.user.id)
          if (profile) {
            setUser(profile)
            setIsAuthenticated(true)
          }
        }
      } catch (error) {
        console.error("Auth check failed:", error)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("[v0] Auth state changed:", event)
      if (event === "SIGNED_IN" && session?.user) {
        console.log("[v0] User signed in, fetching profile...")
        setSupabaseUser(session.user)
        const profile = await fetchUserProfile(session.user.id)
        console.log("[v0] Profile fetched:", profile)
        if (profile) {
          setUser(profile)
          setIsAuthenticated(true)
        }
        setIsLoading(false)
      } else if (event === "SIGNED_OUT") {
        setUser(null)
        setSupabaseUser(null)
        setIsAuthenticated(false)
        setIsLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true)
    try {
      const trimmedEmail = email?.trim()
      const trimmedPassword = password?.trim()

      if (!trimmedEmail || !trimmedPassword) {
        return { success: false, message: "Email and password are required." }
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: trimmedPassword,
      })

      if (error) {
        return { success: false, message: error.message }
      }

      if (data.user) {
        // Update last login timestamp
        await supabase.from("users").update({ last_login: new Date().toISOString() }).eq("id", data.user.id)

        // Log activity
        await supabase.from("activity_logs").insert({
          user_id: data.user.id,
          action: "User Login",
          resource_type: "auth",
          details: { email: trimmedEmail },
        })

        return { success: true }
      }

      return { success: false, message: "Login failed" }
    } catch (error) {
      console.error("Login error:", error)
      return { success: false, message: "An error occurred during login." }
    } finally {
      setIsLoading(false)
    }
  }, [])

  const signup = useCallback(
    async (userData: {
      name: string
      email: string
      password: string
      confirmPassword: string
      department: string
      role: "employee" | "it_technician" | "it_admin"
    }) => {
      setIsLoading(true)
      try {
        if (!userData.name?.trim() || !userData.email?.trim() || !userData.password?.trim()) {
          return { success: false, message: "All fields are required." }
        }

        if (userData.password !== userData.confirmPassword) {
          return { success: false, message: "Passwords do not match." }
        }

        // Sign up with Supabase Auth
        const { data, error } = await supabase.auth.signUp({
          email: userData.email.trim(),
          password: userData.password,
          options: {
            emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || window.location.origin,
          },
        })

        if (error) {
          return { success: false, message: error.message }
        }

        if (data.user) {
          // Create user profile in database
          const { error: profileError } = await supabase.from("users").insert({
            id: data.user.id,
            email: userData.email.trim(),
            name: userData.name.trim(),
            role: userData.role,
            department: userData.department,
            employee_id: `EMP${String(Date.now()).slice(-6)}`,
            status: "active",
          })

          if (profileError) {
            console.error("Error creating user profile:", profileError)
            return { success: false, message: "Failed to create user profile." }
          }

          // Log activity
          await supabase.from("activity_logs").insert({
            user_id: data.user.id,
            action: "User Signup",
            resource_type: "user",
            details: {
              name: userData.name,
              role: userData.role,
              department: userData.department,
            },
          })

          return {
            success: true,
            message: "Account created successfully. Please check your email to verify your account.",
          }
        }

        return { success: false, message: "Signup failed" }
      } catch (error) {
        console.error("Signup error:", error)
        return { success: false, message: "An error occurred during signup." }
      } finally {
        setIsLoading(false)
      }
    },
    [],
  )

  const logout = useCallback(async () => {
    try {
      if (user) {
        // Log activity before logout
        await supabase.from("activity_logs").insert({
          user_id: user.id,
          action: "User Logout",
          resource_type: "auth",
          details: { email: user.email },
        })
      }

      await supabase.auth.signOut()
      setUser(null)
      setSupabaseUser(null)
      setIsAuthenticated(false)
      router.push("/login")
    } catch (error) {
      console.error("Logout error:", error)
    }
  }, [user, router])

  const isITAdmin = user?.role === "it_admin"
  const isITTechnician = user?.role === "it_technician"
  const isITStaff = isITAdmin || isITTechnician
  const isEmployee = user?.role === "employee"

  const value = React.useMemo(
    () => ({
      user,
      supabaseUser,
      login,
      signup,
      logout,
      isAuthenticated,
      isLoading,
      isITStaff,
      isITAdmin,
      isITTechnician,
      isEmployee,
    }),
    [
      user,
      supabaseUser,
      login,
      signup,
      logout,
      isAuthenticated,
      isLoading,
      isITStaff,
      isITAdmin,
      isITTechnician,
      isEmployee,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

export default AuthProvider
