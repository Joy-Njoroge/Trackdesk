import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  // Skip middleware for public routes and static assets
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/auth") ||
    pathname.includes(".")
  ) {
    return NextResponse.next()
  }

  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options))
        },
      },
    },
  )

  const isProtectedRoute = pathname.startsWith("/it") || pathname.startsWith("/employee")

  // A slow-but-eventually-successful auth check used to be treated the same
  // as "definitely logged out" here, bouncing legitimately logged-in users to
  // /login whenever Supabase took more than 5s to respond (which happened
  // repeatedly in practice). Every protected page already has its own
  // client-side auth guard via useAuth(), so this middleware redirect is a
  // fast-path optimization, not the only line of defense -- it should only
  // ever fire on a *confirmed* "no user", never on a timeout or transient
  // error. On uncertainty, fail open and let the page-level guard decide.
  if (isProtectedRoute) {
    const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000))

    try {
      const result = await Promise.race([supabase.auth.getUser(), timeoutPromise])
      if (result && result.data.user === null) {
        const url = request.nextUrl.clone()
        url.pathname = "/login"
        return NextResponse.redirect(url)
      }
    } catch (error) {
      console.error("Auth check error:", error)
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
}
