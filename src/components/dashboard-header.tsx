import Link from "next/link";
import { logoutAction } from "@/app/auth/actions";
import { AuthUser } from "@/lib/auth/server";
import { LogOut, Home, User as UserIcon } from "lucide-react";

interface DashboardHeaderProps {
  title: string;
  user: AuthUser;
  roleBadge: string;
}

export function DashboardHeader({ title, user, roleBadge }: DashboardHeaderProps) {
  return (
    <header className="border-b bg-white">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex min-h-[44px] items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 font-bold text-white shadow-sm">
              FB
            </div>
            <span className="hidden font-bold tracking-tight text-slate-900 sm:inline-block">
              FunBees English
            </span>
          </Link>
          <div className="h-4 w-px bg-slate-200" />
          <h1 className="text-xs sm:text-sm font-semibold text-slate-800 line-clamp-1">{title}</h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <UserIcon className="h-4 w-4" />
            </div>
            <div className="text-left">
              <p className="max-w-[70px] truncate text-xs font-semibold text-slate-900 sm:max-w-none">
                {user.name.split(" ")[0]}
              </p>
              <span className="rounded bg-amber-100 px-1 py-0.5 text-[9px] font-medium text-amber-800 sm:text-[10px]">
                {roleBadge}
              </span>
            </div>
          </div>

          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <LogOut className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden xs:inline">Sign Out</span>
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}

export default DashboardHeader;

