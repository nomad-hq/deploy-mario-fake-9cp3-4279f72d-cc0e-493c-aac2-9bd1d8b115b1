import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Next.js 16: the "middleware" file convention was renamed to "proxy".
// /sign-in, /sign-up and /oauth-callback are PUBLIC (not in the matcher).
// The middleware only checks for a token's presence; the emailVerified gate
// lives in app/app/layout.tsx, which redirects unverified users to /verify-email.
export function proxy(request: NextRequest) {
  const token = request.cookies.get("nomad_token")?.value
  const path = request.nextUrl.pathname
  if ((path.startsWith("/app") || path.startsWith("/verify-email")) && !token) {
    return NextResponse.redirect(new URL("/sign-in", request.url))
  }
  return NextResponse.next()
}

export const config = { matcher: ["/app/:path*", "/verify-email"] }
