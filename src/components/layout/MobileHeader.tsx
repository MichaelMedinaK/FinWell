'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Menu, X } from 'lucide-react';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { cn } from '@/lib/cn';
import { AlertCountBadge } from './AlertCountBadge';
import { BrandLogo } from './BrandLogo';
import { isActivePath, NAV_ITEMS } from './nav-items';

interface MobileHeaderProps {
  alertCount: number;
  userName: string;
  userEmail: string;
}

export function MobileHeader({ alertCount, userName, userEmail }: MobileHeaderProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const closeMenu = () => setIsOpen(false);
  const pageTitle = NAV_ITEMS.find((item) => isActivePath(pathname, item.href))?.label ?? 'FinWell';

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen]);

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-[35] bg-slate-900/40 md:hidden" onClick={closeMenu} aria-hidden />}

      <header className="sticky top-0 z-40 border-b border-slate-200 bg-surface/95 backdrop-blur md:hidden">
        <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" onClick={closeMenu} aria-label="FinWell, ir al inicio" className="shrink-0">
              <BrandLogo showName={false} />
            </Link>
            <p className="truncate text-lg font-bold tracking-tight text-slate-900">{pageTitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen((open) => !open)}
            aria-expanded={isOpen}
            aria-controls="mobile-menu"
            aria-label={isOpen ? 'Cerrar menú' : 'Abrir menú'}
            className="relative inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            {isOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            Menú
            {!isOpen && <AlertCountBadge count={alertCount} className="absolute -right-1.5 -top-1.5" />}
          </button>
        </div>

        {isOpen && (
          <div
            id="mobile-menu"
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-5rem)] overflow-y-auto border-b border-slate-200 bg-surface p-4 shadow-xl"
          >
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-sky-600 text-base font-bold text-white"
                aria-hidden
              >
                {userName.trim().charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{userName}</p>
                <p className="truncate text-xs text-slate-500">{userEmail}</p>
              </div>
            </div>

            <p className="mb-2 mt-4 px-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Ir a</p>
            <nav aria-label="Menú de navegación">
              <ul className="space-y-1.5">
                {NAV_ITEMS.map((item) => {
                  const isActive = isActivePath(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={closeMenu}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'flex items-center gap-3 rounded-2xl p-2.5 transition',
                          isActive ? 'bg-emerald-50 ring-1 ring-emerald-200' : 'hover:bg-slate-100',
                        )}
                      >
                        <span
                          className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', item.iconClassName)}
                        >
                          <Icon className="h-6 w-6" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-slate-900">{item.label}</span>
                          <span className="block truncate text-xs text-slate-500">{item.description}</span>
                        </span>
                        {item.showsAlertCount && <AlertCountBadge count={alertCount} />}
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200 pt-4">
              <div className="rounded-xl border border-slate-200">
                <ThemeToggle />
              </div>
              <div className="rounded-xl border border-slate-200">
                <LogoutButton />
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
