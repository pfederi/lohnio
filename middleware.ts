import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSafeRedirect } from "@/lib/utils/safe-redirect";

const PROTECTED_PATHS = ["/", "/employees", "/payroll", "/yearly", "/settings", "/invite", "/admin"];
const AUTH_PATHS = ["/auth/login", "/auth/signup"];
const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL;

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATHS.some(
    (p) => p === pathname || (p !== "/" && pathname.startsWith(p))
  );
}

function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function isAuthPath(pathname: string): boolean {
  return AUTH_PATHS.some((p) => pathname.startsWith(p));
}

export async function middleware(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.next(request);
  }

  const response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  if (isProtectedPath(pathname) && !user) {
    const redirectTo = pathname + request.nextUrl.search;
    const loginUrl = request.nextUrl.clone();
    loginUrl.searchParams.set("redirect", redirectTo);
    loginUrl.pathname = pathname === "/invite" ? "/auth/signup" : "/auth/login";
    return NextResponse.redirect(loginUrl);
  }

  if (user && isAdminPath(pathname) && ADMIN_EMAIL && user.email !== ADMIN_EMAIL) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/";
    homeUrl.search = "";
    return NextResponse.redirect(homeUrl);
  }

  if (user && isAuthPath(pathname)) {
    const redirectParam = request.nextUrl.searchParams.get("redirect") ?? "/";
    const safeRedirect = getSafeRedirect(redirectParam, "/");
    const targetUrl = request.nextUrl.clone();
    targetUrl.pathname = safeRedirect.split("?")[0];
    const queryStart = safeRedirect.indexOf("?");
    targetUrl.search = queryStart >= 0 ? safeRedirect.slice(queryStart) : "";
    targetUrl.searchParams.delete("redirect");
    return NextResponse.redirect(targetUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api|.*\\.(?:svg|png|jpg|jpeg|gif|webp|pdf)$).*)",
  ],
};
