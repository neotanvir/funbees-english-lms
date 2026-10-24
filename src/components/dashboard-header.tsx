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
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 font-bold text-white shadow-sm">
              FB
            </div>
            <span className="hidden font-bold tracking-tight text-slate-900 sm:inline-block">
              FunBees English
            </span>
          </Link>
          <div className="h-4 w-px bg-slate-200" />
          <h1 className="text-sm font-semibold text-slate-800">{title}</h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <UserIcon className="h-4 w-4" />
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-semibold text-slate-900">{user.name}</p>
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                {roleBadge}
              </span>
            </div>
          </div>

          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5 text-slate-500" />
              Sign Out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}

export default DashboardHeader;

