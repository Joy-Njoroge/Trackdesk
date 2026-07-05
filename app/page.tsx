"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { useAuth } from "@/lib/auth"
import { MainNav } from "@/components/main-nav"
import { Button } from "@/components/ui/button"
import {
  Loader2,
  LayoutDashboard,
  HardDrive,
  Ticket,
  FileText,
  Users,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from "lucide-react"
import Link from "next/link"

const highlights = [
  {
    icon: LayoutDashboard,
    title: "Live Dashboards",
    description: "Real-time stats for IT staff and employees alike.",
  },
  {
    icon: Ticket,
    title: "Fast Ticketing",
    description: "Raise, track, and resolve support requests in one place.",
  },
  {
    icon: HardDrive,
    title: "Asset Tracking",
    description: "Know exactly who has what, and its full history.",
  },
  {
    icon: FileText,
    title: "Request Workflow",
    description: "Request new equipment and track every approval stage.",
  },
]

const features = [
  {
    icon: LayoutDashboard,
    title: "Intuitive Dashboards",
    description:
      "Get a quick overview of your IT operations with customizable dashboards for both IT staff and employees.",
    span: "lg:col-span-2",
    tint: "from-blue-50 to-white",
  },
  {
    icon: Ticket,
    title: "Efficient Ticket Management",
    description: "Streamline support requests, track progress, and resolve issues faster.",
    tint: "from-purple-50 to-white",
  },
  {
    icon: HardDrive,
    title: "Comprehensive Asset Tracking",
    description: "A detailed inventory of every asset, its status, assignment, and maintenance history.",
    tint: "from-purple-50 to-white",
  },
  {
    icon: Users,
    title: "User & Role Management",
    description: "Manage accounts, assign roles, and control access permissions with ease.",
    tint: "from-blue-50 to-white",
  },
  {
    icon: FileText,
    title: "Asset Request Workflow",
    description: "Simplify requesting new equipment and track every approval stage.",
    tint: "from-blue-50 to-white",
  },
  {
    icon: ShieldCheck,
    title: "Secure & Reliable",
    description: "Row-level security on every table, so sensitive IT data stays protected.",
    span: "lg:col-span-2",
    tint: "from-purple-50 to-white",
  },
]

export default function HomePage() {
  const { isAuthenticated, isLoading, isITAdmin, isITTechnician, isEmployee } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      if (isITAdmin || isITTechnician) {
        router.replace("/it")
      } else if (isEmployee) {
        router.replace("/employee")
      }
    }
  }, [isAuthenticated, isLoading, isITAdmin, isITTechnician, isEmployee, router])

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
        <p className="ml-4 text-lg text-gray-700">Loading application...</p>
      </div>
    )
  }

  // Public marketing landing page for logged-out visitors. Logged-in users
  // never see this -- the effect above redirects them to their dashboard.
  return (
    <div className="flex flex-col w-full min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-purple-950">
      <MainNav />
      <main className="flex flex-1 flex-col overflow-x-hidden">
        <section className="relative overflow-hidden px-4 py-16 md:py-24">
          <div
            className="pointer-events-none absolute -top-20 -left-20 h-72 w-72 rounded-full bg-blue-500/30 blur-3xl animate-blob"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute top-10 right-0 h-80 w-80 rounded-full bg-purple-500/30 blur-3xl animate-blob animation-delay-2000"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl animate-blob animation-delay-4000"
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-6xl grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm font-medium text-blue-200 shadow-sm backdrop-blur">
                <Sparkles className="h-4 w-4" />
                IT Asset & Ticket Management
              </div>

              <h1 className="mt-6 text-4xl md:text-6xl font-bold tracking-tight text-white">
                Track Smarter,{" "}
                <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                  Resolve Faster
                </span>
              </h1>
              <p className="mt-6 text-lg text-gray-300 max-w-xl">
                One place to track equipment, manage support tickets, and keep your team running smoothly &mdash; for
                IT staff and employees alike.
              </p>

              <div className="mt-8 flex flex-wrap gap-4">
                <Link href="/login">
                  <Button
                    size="lg"
                    className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg shadow-blue-500/20"
                  >
                    Login
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button size="lg" variant="outline" className="border-white/30 bg-white/10 text-white backdrop-blur hover:bg-white/20">
                    Sign Up
                  </Button>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-300">
                {["Role-based access", "Real-time updates", "Full audit trail"].map((item) => (
                  <div key={item} className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-blue-400" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="relative hidden lg:block">
              <div className="absolute -top-6 -left-6 z-10 rounded-2xl border bg-white p-3 shadow-xl">
                <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600">
                    <Ticket className="h-4 w-4 text-white" />
                  </div>
                  Ticket Resolved
                </div>
              </div>
              <div className="absolute -bottom-6 -right-4 z-10 rounded-2xl border bg-white p-3 shadow-xl">
                <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-purple-600">
                    <HardDrive className="h-4 w-4 text-white" />
                  </div>
                  Asset Assigned
                </div>
              </div>

              <div className="rounded-2xl border bg-white p-6 shadow-2xl rotate-1">
                <div className="flex items-center justify-between border-b pb-3">
                  <div className="flex gap-1.5">
                    <div className="h-2.5 w-2.5 rounded-full bg-red-400" />
                    <div className="h-2.5 w-2.5 rounded-full bg-yellow-400" />
                    <div className="h-2.5 w-2.5 rounded-full bg-green-400" />
                  </div>
                  <div className="text-xs font-medium text-gray-400">IT Admin Dashboard</div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  {[
                    { label: "Assets", color: "from-blue-500 to-blue-600" },
                    { label: "Tickets", color: "from-purple-500 to-purple-600" },
                    { label: "Users", color: "from-blue-400 to-purple-500" },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-xl bg-gray-50 p-3">
                      <div className={`h-1.5 w-8 rounded-full bg-gradient-to-r ${stat.color} mb-2`} />
                      <div className="h-5 w-10 rounded bg-gray-200" />
                      <p className="mt-1 text-xs text-gray-500">{stat.label}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 space-y-2">
                  {[80, 55, 70].map((width, i) => (
                    <div key={i} className="h-2.5 rounded-full bg-gray-100">
                      <div
                        className="h-2.5 rounded-full bg-gradient-to-r from-blue-400 to-purple-400"
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="relative mx-auto max-w-6xl mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {highlights.map((item) => (
              <div
                key={item.title}
                className="group rounded-xl border bg-white/90 backdrop-blur p-4 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg hover:border-blue-200"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 shadow-sm transition-transform group-hover:scale-110">
                  <item.icon className="h-5 w-5 text-white" />
                </div>
                <p className="mt-3 font-semibold text-gray-900">{item.title}</p>
                <p className="text-sm text-gray-600">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="px-4 py-16 md:py-20">
          <div className="mx-auto max-w-6xl">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-white">Everything you need to run IT support</h2>
              <p className="mt-2 text-gray-300">From day-one onboarding to day-to-day ticket resolution.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className={`group rounded-2xl border bg-gradient-to-br ${feature.tint} p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl hover:border-blue-200 ${feature.span || ""}`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 shadow-md transition-transform group-hover:scale-110 group-hover:rotate-3">
                    <feature.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-gray-900">{feature.title}</h3>
                  <p className="mt-1 text-gray-600">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-16">
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 px-8 py-14 text-center">
            <div
              className="pointer-events-none absolute -top-10 -right-10 h-64 w-64 rounded-full bg-white/10 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-16 -left-10 h-64 w-64 rounded-full bg-white/10 blur-3xl"
              aria-hidden="true"
            />
            <p className="relative text-sm font-semibold uppercase tracking-wide text-blue-100">Ready to start?</p>
            <h2 className="relative mt-2 text-3xl md:text-4xl font-bold text-white">
              Bring order to your IT operations
            </h2>
            <p className="relative mt-3 text-blue-100 max-w-2xl mx-auto">
              Whether you're reporting an issue or managing a fleet of assets, TrackDesk keeps everyone on the same
              page.
            </p>
            <div className="relative mt-8 flex justify-center gap-4">
              <Link href="/signup">
                <Button size="lg" className="bg-white text-blue-700 hover:bg-blue-50">
                  Get Started
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10">
                  Login
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
