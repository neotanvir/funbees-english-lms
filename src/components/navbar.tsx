import Link from "next/link";
import { getCurrentUser, AuthUser } from "@/lib/auth/server";
import { LogIn, LayoutDashboard } from "lucide-react";
import { MobileNav } from "@/components/mobile-nav";

export async function Navbar({ user: initialUser }: { user?: AuthUser | null } = {}) {
  const user = initialUser !== undefined ? initialUser : await getCurrentUser();

  let dashboardHref = "/student";
  if (user?.role === "ADMIN") dashboardHref = "/admin";
  else if (user?.role === "INSTRUCTOR") dashboardHref = "/instructor";

  return (
    <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur-sm">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 font-bold text-white shadow-sm">
              FB
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">
                FunBees English
              </span>
              <span className="block text-[10px] font-medium text-amber-700">
                LMS Platform
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 sm:flex" aria-label="Main navigation">
            <Link href="/" className="hover:text-amber-600 transition rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 px-1 py-0.5">
              Home
            </Link>
            <Link href="/courses" className="hover:text-amber-600 transition rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 px-1 py-0.5">
              Courses
            </Link>
            <Link href="/blog" className="hover:text-amber-600 transition rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 px-1 py-0.5">
              Blog
            </Link>
            <Link href="/about" className="hover:text-amber-600 transition rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 px-1 py-0.5">
              About Us
            </Link>
            <Link href="/contact" className="hover:text-amber-600 transition rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 px-1 py-0.5">
              Contact
            </Link>
          </nav>
        </div>

        {/* Desktop Auth Actions */}
        <div className="hidden sm:flex items-center gap-3">
          {user ? (
            <Link
              href={dashboardHref}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-600 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              Dashboard ({user.name.split(" ")[0]})
            </Link>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <LogIn className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                Sign In
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-amber-600 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Navigation Drawer */}
        <MobileNav
          user={user ? { name: user.name, role: user.role } : null}
          dashboardHref={dashboardHref}
        />
      </div>
    </header>
  );
}

export default Navbar;
