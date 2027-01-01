
'use client';

import { Suspense, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser, logout, type AuthUser } from '@/lib/auth';

function AdminLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const currentUser = await getCurrentUser();

        if (active) {
          setUser(currentUser);
        }
      } catch {
        if (active) {
          router.replace('/login');
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    void verifySession();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await logout();
      router.replace('/login');
      router.refresh();
    } catch {
      setLoggingOut(false);
      alert('Unable to log out. Please try again.');
    }
  }

  if (checking || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="text-center">
          <div className="mx-auto mb-4 size-9 animate-spin rounded-full border-4 border-slate-300 border-t-amber-500" />
          <p className="text-sm text-slate-600">
            Verifying administrator session...
          </p>
        </div>
      </main>
    );
  }

  const navigation = [
    { label: 'Dashboard', href: '/admin', icon: '▦' },
    { label: 'Pages', href: '/admin/pages', icon: '▤' },
    { label: 'Navigation Menus', href: '/admin/navigation', icon: '☷' },
    { label: 'News & Events', href: '/admin/news', icon: '▣' },
    { label: 'Media Library', href: '/admin/media', icon: '▧' },
    { label: 'Website Settings', href: '/admin/settings', icon: '⚙' },
  ];

  return (
    <div className="flex min-h-screen bg-slate-100">
      <aside className="flex w-64 shrink-0 flex-col bg-slate-950 text-white">
        <div className="border-b border-white/10 px-6 py-6">
          <h1 className="font-serif text-xl font-bold">
            Cauvery College
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Website Administration
          </p>
        </div>

        <div className="border-b border-white/10 px-6 py-5">
          <p className="text-xs uppercase tracking-wider text-slate-400">
            Administration
          </p>
          <p className="mt-2 font-semibold">{user.name}</p>
          <p className="mt-1 break-all text-xs text-slate-400">
            {user.email}
          </p>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Main Menu
          </p>

          {navigation.map((item) => {
            const isActive =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                  isActive
                    ? 'bg-amber-500 font-semibold text-slate-950'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="w-5 text-center text-lg">
                  {item.icon}
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <Link
            href="/"
            className="mb-2 block rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/10"
          >
            ← View Public Website
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full rounded-lg px-3 py-3 text-left text-sm text-red-300 hover:bg-red-500/10 disabled:opacity-50"
          >
            {loggingOut ? 'Signing out...' : '↪ Sign Out'}
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex min-h-20 items-center justify-between border-b border-slate-200 bg-white px-8">
          <div>
            <p className="text-sm text-slate-500">
              Cauvery College, Gonikoppal
            </p>
            <h2 className="text-lg font-semibold text-slate-900">
              Content Management System
            </h2>
          </div>

          <div className="text-right">
            <p className="text-sm font-semibold text-slate-800">
              {user.name}
            </p>
            <p className="text-xs text-slate-500">
              Administrator
            </p>
          </div>
        </header>

        <main className="p-8">{children}</main>
      </div>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-100">
          <p className="text-sm text-slate-600">
            Loading administration panel...
          </p>
        </main>
      }
    >
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </Suspense>
  );
}
