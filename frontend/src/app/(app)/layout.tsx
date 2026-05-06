"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import clsx from "clsx";
import { useAuth } from "@/lib/auth-context";
import {
  CurrentProjectProvider,
  useCurrentProject,
} from "@/lib/current-project-context";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <CurrentProjectProvider>
      <AppShell>{children}</AppShell>
    </CurrentProjectProvider>
  );
}

function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { current } = useCurrentProject();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-ink-dim text-sm">
        Loading…
      </div>
    );
  }

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: HomeIcon },
    { href: "/projects", label: "Projects", icon: FolderIcon },
  ];

  const isAdmin = current?.role === "admin";
  const initials = user.full_name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex min-h-screen bg-bg-elev">
      <aside className="w-60 shrink-0 border-r border-line bg-white px-3 py-5 flex flex-col">
        <div className="px-2 mb-6 flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-white text-sm font-semibold">
            S
          </div>
          <Link href="/dashboard" className="text-base font-semibold tracking-tight">
            Stride
          </Link>
        </div>

        <nav className="flex-1 space-y-0.5">
          {navItems.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors",
                  active
                    ? "bg-bg-elev text-ink font-medium"
                    : "text-ink-dim hover:bg-bg-elev hover:text-ink",
                )}
              >
                <Icon className={clsx("h-4 w-4", active ? "text-accent" : "text-ink-mute")} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {current && (
          <div className="border-t border-line pt-4 mt-4">
            <div className="px-2 mb-1 text-[10px] uppercase tracking-wide text-ink-mute">
              Current project
            </div>
            <div className="px-2 flex items-center justify-between gap-2">
              <span className="text-sm truncate font-medium" title={current.name}>
                {current.name}
              </span>
              <span
                className={clsx(
                  "shrink-0 text-[10px] uppercase tracking-wide rounded px-1.5 py-0.5 border font-medium",
                  isAdmin
                    ? "border-accent/30 text-accent bg-accent/5"
                    : "border-line text-ink-dim bg-bg-elev",
                )}
              >
                {isAdmin ? "Admin" : "Member"}
              </span>
            </div>
            <div className="px-2 mt-1.5 text-[11px] text-ink-mute leading-snug">
              {isAdmin
                ? "You can manage tasks, members & settings."
                : "You can update status of tasks assigned to you."}
            </div>
          </div>
        )}

        <div className="border-t border-line pt-3 mt-4">
          <div className="px-2 mb-2 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-elev border border-line text-xs font-medium text-ink-dim shrink-0">
              {initials || "?"}
            </div>
            <div className="min-w-0">
              <div className="text-sm text-ink truncate font-medium">{user.full_name}</div>
              <div className="text-xs text-ink-mute truncate">{user.email}</div>
            </div>
          </div>
          <button
            onClick={() => {
              logout();
              router.replace("/login");
            }}
            className="btn-ghost w-full justify-start"
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 min-w-0 overflow-x-hidden bg-bg">{children}</main>
    </div>
  );
}

function HomeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}

function FolderIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M4 4h5l2 3h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
    </svg>
  );
}
