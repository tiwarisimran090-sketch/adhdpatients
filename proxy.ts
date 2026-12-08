import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.redirect(new URL("/auth?error=configuration", request.url));

  // Fast check: If no auth cookies exist at all, redirect to /auth instantly (0ms)
  const allCookies = request.cookies.getAll();
  const hasAuthCookie = allCookies.some(c => c.name.startsWith("sb-") || c.name.includes("auth-token") || c.name.includes("neurovia_"));
  if (!hasAuthCookie && request.nextUrl.pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/auth", request.url));
  }

  const client = createServerClient(url, key, { cookies: {
    getAll: () => request.cookies.getAll(),
    setAll(values) {
      values.forEach(({name,value}) => request.cookies.set(name,value));
      response = NextResponse.next({ request });
      values.forEach(({name,value,options}) => response.cookies.set(name,value,options));
    },
  }});

  try {
    const userPromise = client.auth.getUser();
    const timeoutPromise = new Promise<{ data: { user: null } }>((resolve) =>
      setTimeout(() => resolve({ data: { user: null } }), 1200)
    );
    const result = await Promise.race([userPromise, timeoutPromise]);
    const user = result?.data?.user;
    if (!user && !hasAuthCookie && request.nextUrl.pathname.startsWith("/dashboard")) {
      const redirect = NextResponse.redirect(new URL("/auth", request.url));
      response.cookies.getAll().forEach(c => redirect.cookies.set(c));
      return redirect;
    }
  } catch {
    // Client-side NeuroviaApp will enforce auth
  }

  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = { matcher: ["/dashboard/:path*"] };
